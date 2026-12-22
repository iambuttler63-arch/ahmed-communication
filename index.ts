import {createClient} from 'npm:@supabase/supabase-js@2'
import {createHmac} from 'node:crypto'
const env=(k:string)=>Deno.env.get(k)!
const db=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'))
const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info'}
const out=(d:unknown,status=200)=>Response.json(d,{status,headers:h})
const rp=(p:string,body?:unknown)=>fetch('https://api.razorpay.com/v1/'+p,{method:body?'POST':'GET',headers:{Authorization:'Basic '+btoa(env('RAZORPAY_KEY_ID')+':'+env('RAZORPAY_KEY_SECRET')),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}).then(r=>r.json())
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:h})
 const b=await req.json()
 if(b.action==='create'){
  if(!/^[6-9]\d{9}$/.test(b.customer?.mobile)||!b.customer.name?.trim())return out({error:'Enter your name and a 10-digit mobile number'},400)
  if(b.customer.fulfilment==='delivery'&&(!b.customer.address?.trim()||!/^\d{6}$/.test(b.customer.pin)))return out({error:'Enter address and 6-digit PIN'},400)
  const {data:o,error}=await db.rpc('place_order',{c:b.customer,items:b.items})
  if(error)return out({error:error.message},400)
  const r=await rp('orders',{amount:o.total*100,currency:'INR',receipt:o.code})
  if(!r.id)return out({error:'Payment could not be started'},502)
  await db.from('orders').update({rp_order:r.id}).eq('id',o.id)
  return out({key:env('RAZORPAY_KEY_ID'),order_id:r.id,amount:r.amount,code:o.code})
 }
 if(b.action==='verify'){
  const sig=createHmac('sha256',env('RAZORPAY_KEY_SECRET')).update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest('hex')
  if(sig!==b.razorpay_signature)return out({error:'Invalid signature'},400)
  const p=await rp('payments/'+b.razorpay_payment_id)
  if(p.status!=='captured'||p.order_id!==b.razorpay_order_id)return out({error:'Payment not captured yet. Check order tracking shortly.'},400)
  const {data}=await db.from('orders').update({status:'Paid',rp_payment:p.id}).eq('rp_order',p.order_id).eq('status','Payment Pending').select()
  if(!data?.length){const {data:o}=await db.from('orders').select('status').eq('rp_order',p.order_id).single()
   if(o?.status==='Cancelled')return out({error:'Payment arrived after the order expired. Contact the shop for a refund.'},409)}
  return out({ok:true})
 }
 if(b.action==='track'){
  const {data}=await db.from('orders').select('code,status,total,fulfilment').eq('code',String(b.code).toUpperCase()).eq('mobile',b.mobile).maybeSingle()
  return data?out(data):out({error:'No matching order'},404)
 }
 return out({error:'Unknown action'},400)
})

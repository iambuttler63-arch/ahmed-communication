import {useEffect,useState,type FormEvent} from 'react'
import {useParams} from 'react-router-dom'
import {db,inr} from './db'
export function Repair(){
 const [msg,setMsg]=useState('')
 async function send(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget
  const {error}=await db.from('repair_requests').insert(Object.fromEntries(new FormData(form)))
  setMsg(error?'Request not sent. Check the mobile number and try again.':'Repair request received. The shop will contact you.');if(!error)form.reset()}
 return <form onSubmit={send} className="max-w-lg space-y-3"><h1 className="text-2xl font-bold">Mobile and laptop repair</h1>
  <input name="name" placeholder="Your name" required/><input name="mobile" placeholder="Mobile number" required/>
  <select name="district"><option>Doda</option><option>Kishtwar</option></select><input name="town" placeholder="Town or village" required/>
  <select name="device"><option>Mobile</option><option>Laptop</option></select><input name="brand" placeholder="Brand"/><input name="model" placeholder="Model"/>
  <textarea name="problem" placeholder="Describe the problem" required maxLength={1000}/><input name="location" placeholder="Preferred service location"/>
  <button>Send request</button><p role="status">{msg}</p></form>
}
export function Product({add}:{add:(id:string,stock:number)=>void}){
 const {id}=useParams(),[p,setP]=useState<any>(),[done,setDone]=useState(false)
 useEffect(()=>{db.from('products').select('*').eq('id',id!).maybeSingle().then(r=>setP(r.data??null))},[id])
 if(p===undefined)return <p>Loading</p>
 if(!p)return <p>This product is not available.</p>
 return <div className="grid md:grid-cols-2 gap-4">{p.image_url&&<img src={p.image_url} alt={p.name} className="w-full"/>}<div className="space-y-2">
  <h1 className="text-2xl font-bold">{p.name}</h1><p>{p.brand} {p.category}. {p.kind}{p.condition&&`, ${p.condition}`}</p><p className="whitespace-pre-line">{p.details}</p>
  {p.defects&&<p className="text-red-700">Known defects: {p.defects}</p>}<p className="text-xl font-bold">{inr(p.price)}</p>
  <button disabled={!p.stock} onClick={()=>{add(p.id,p.stock);setDone(true)}}>{!p.stock?'Sold out':done?'In cart':'Add to cart'}</button></div></div>
}
export function Info(){
 const [s,setS]=useState<any>({})
 useEffect(()=>{db.from('settings').select('*').single().then(r=>setS(r.data??{}))},[])
 return <div className="space-y-4 max-w-2xl">{[['About us',s.about],['Contact',[s.address,s.phone,s.hours].filter(Boolean).join('\n')],['Privacy policy',s.privacy],['Terms and conditions',s.terms],['Refund and cancellation',s.refunds]].map(([t,b])=><section key={t}><h2 className="font-bold text-lg">{t}</h2><p className="whitespace-pre-line">{b||'Not published yet.'}</p></section>)}</div>
}

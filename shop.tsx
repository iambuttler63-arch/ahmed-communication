import {useEffect,useState,FormEvent} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {db,inr,api} from './db'
type P={id:string;name:string;brand:string;category:string;kind:string;condition:string;price:number;stock:number;details:string;defects:string;image_url:string}
type C={cart:Record<string,number>;setCart:(c:Record<string,number>)=>void}
const useProducts=()=>{const [p,set]=useState<P[]>([]);useEffect(()=>{db.from('products').select('*').eq('active',true).order('created_at',{ascending:false}).then(r=>set(r.data??[]))},[]);return p}
export function Shop({cart,setCart}:C){
 const all=useProducts(),[q,setQ]=useState(''),[sp,setSp]=useSearchParams(),[sort,setSort]=useState('new'),[max,setMax]=useState('')
 const kind=sp.get('kind')??'',cat=sp.get('cat')??''
 const filter=(k:string,v:string)=>{const n=new URLSearchParams(sp);v?n.set(k,v):n.delete(k);setSp(n)}
 const list=all.filter(p=>(!kind||p.kind===kind)&&(!cat||p.category===cat)&&(!max||p.price<=+max)&&`${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q.toLowerCase())||p.details?.toLowerCase().includes(q.toLowerCase()))
 if(sort!=='new')list.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price)
 return <><div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4"><input placeholder="Search phones, laptops, accessories" value={q} onChange={e=>setQ(e.target.value)}/><select value={kind} onChange={e=>filter('kind',e.target.value)}><option value="">All</option><option>New</option><option>Second-Hand</option><option>Refurbished</option></select><select value={cat} onChange={e=>filter('cat',e.target.value)}><option value="">All categories</option>{['Phones','Laptops','Tablets','Accessories'].map(c=><option key={c}>{c}</option>)}</select><input type="number" placeholder="Max price" value={max} onChange={e=>setMax(e.target.value)}/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest</option><option value="low">Lowest price</option><option value="high">Highest price</option></select></div>
 {!list.length&&<p>No products to show yet.</p>}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{list.map(p=><article key={p.id} className="bg-white rounded-lg p-3">
  {p.image_url&&<img src={p.image_url} alt={p.name} loading="lazy" className="aspect-square object-contain w-full"/>}
  <h2 className="font-semibold"><Link to={`/product/${p.id}`}>{p.name}</Link></h2><p className="text-sm">{p.kind}{p.condition&&`, ${p.condition}`}</p><p className="text-sm">{p.details}</p>
  {p.defects&&<p className="text-sm text-red-700">Known defects: {p.defects}</p>}<p className="font-bold">{inr(p.price)}</p>
  <button disabled={(cart[p.id]??0)>=p.stock} onClick={()=>setCart({...cart,[p.id]:(cart[p.id]??0)+1})}>{p.stock?(cart[p.id]??0)>=p.stock?'In cart':'Add to cart':'Sold out'}</button>
 </article>)}</div></>
}
export function Cart({cart,setCart}:C){
 const all=useProducts(),items=all.filter(p=>cart[p.id])
 const [f,set]=useState({name:'',mobile:'',district:'Doda',fulfilment:'delivery',address:'',pin:''}),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[s,setS]=useState<any>()
 useEffect(()=>{db.from('settings').select('*').single().then(r=>setS(r.data))},[])
 const fee=f.fulfilment==='delivery'?(f.district==='Doda'?s?.fee_doda:s?.fee_kishtwar)??0:0
 const total=items.reduce((a,p)=>a+p.price*cart[p.id],0)+fee
 const field=(k:keyof typeof f,label:string)=><input required placeholder={label} value={f[k]} onChange={e=>set({...f,[k]:e.target.value})}/>
 async function pay(e:FormEvent){e.preventDefault();setBusy(true);setMsg('')
  try{
   if(!(window as any).Razorpay)await new Promise((ok,no)=>{const x=document.createElement('script');x.src='https://checkout.razorpay.com/v1/checkout.js';x.onload=ok;x.onerror=no;document.body.append(x)})
   const o=await api({action:'create',customer:f,items:items.map(p=>({id:p.id,qty:cart[p.id]}))})
   new (window as any).Razorpay({key:o.key,order_id:o.order_id,amount:o.amount,name:'Ahmed Communication',prefill:{contact:f.mobile},modal:{ondismiss:()=>setBusy(false)},
    handler:async(r:object)=>{try{await api({action:'verify',...r});setCart({});setMsg(`Payment received. Your order ID is ${o.code}. Save it to track your order.`)}catch(x:any){setMsg(`${x.message} Order ID: ${o.code}`)}setBusy(false)}}).open()
  }catch(x:any){setMsg(x.message??'Could not load payment');setBusy(false)}
 }
 return <div className="max-w-lg space-y-3">{msg&&<p className="bg-white p-3 rounded">{msg}</p>}
 {!items.length?<p>Your cart is empty.</p>:<form onSubmit={pay} className="space-y-3">
  {items.map(p=><p key={p.id} className="flex justify-between gap-2">{p.name} × {cart[p.id]}<span>{inr(p.price*cart[p.id])}</span><button type="button" onClick={()=>{const c={...cart};delete c[p.id];setCart(c)}}>Remove</button></p>)}
  {field('name','Full name')}{field('mobile','Mobile number')}
  <select value={f.district} onChange={e=>set({...f,district:e.target.value})}><option>Doda</option><option>Kishtwar</option></select>
  <select value={f.fulfilment} onChange={e=>set({...f,fulfilment:e.target.value})}><option value="delivery">Home delivery</option><option value="pickup">Shop pickup</option></select>
  {f.fulfilment==='delivery'?<>{field('address','Town or village and full address')}{field('pin','PIN code')}</>:<p>{s?.address} {s?.hours}</p>}
  <p className="font-bold">Delivery {inr(fee)}. Total {inr(total)}</p><button disabled={busy}>Pay online</button></form>}</div>
}
export function Track(){
 const [code,setC]=useState(''),[mobile,setM]=useState(''),[r,setR]=useState('')
 return <form className="max-w-sm space-y-3" onSubmit={async e=>{e.preventDefault();try{const o=await api({action:'track',code,mobile});setR(`${o.status}, ${inr(o.total)}, ${o.fulfilment}`)}catch(x:any){setR(x.message)}}}>
 <input placeholder="Order ID" value={code} onChange={e=>setC(e.target.value)}/><input placeholder="Mobile number" value={mobile} onChange={e=>setM(e.target.value)}/><button>Track order</button><p>{r}</p></form>
}

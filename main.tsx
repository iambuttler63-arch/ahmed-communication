import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,Link} from 'react-router-dom'
import {useEffect,useState} from 'react'
import {Shop,Cart,Track} from './shop'
import Admin from './admin'
import {Repair,Product,Info} from './extra'
import './style.css'
function App(){
 const [cart,setCart]=useState<Record<string,number>>(()=>{try{return JSON.parse(localStorage.cart)}catch{return {}}})
 useEffect(()=>{localStorage.cart=JSON.stringify(cart)},[cart])
 return <BrowserRouter><div className="min-h-screen bg-slate-100 text-slate-900">
  <header className="bg-[#0b1f4d] text-white p-4 flex flex-wrap gap-4"><Link to="/" className="font-bold text-xl mr-auto">Ahmed Communication</Link><Link to="/cart">Cart ({Object.values(cart).reduce((a,b)=>a+b,0)})</Link><Link to="/track">Track order</Link><Link to="/repair">Repairs</Link><Link to="/info">About</Link><nav className="w-full flex flex-wrap gap-4 text-sm">{[['New phones','kind=New&cat=Phones'],['Used phones','kind=Second-Hand&cat=Phones'],['New laptops','kind=New&cat=Laptops'],['Used laptops','kind=Second-Hand&cat=Laptops'],['Accessories','cat=Accessories']].map(([t,q])=><Link key={t} to={`/?${q}`}>{t}</Link>)}</nav></header>
  <main className="max-w-5xl mx-auto p-4"><Routes><Route path="/" element={<Shop cart={cart} setCart={setCart}/>}/><Route path="/cart" element={<Cart cart={cart} setCart={setCart}/>}/><Route path="/track" element={<Track/>}/><Route path="/repair" element={<Repair/>}/><Route path="/info" element={<Info/>}/><Route path="/product/:id" element={<Product add={(id,stock)=>setCart(c=>({...c,[id]:Math.min((c[id]??0)+1,stock)}))}/>}/><Route path="/admin" element={<Admin/>}/></Routes></main>
 </div></BrowserRouter>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')

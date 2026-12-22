import {createClient} from '@supabase/supabase-js'
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const inr=(n:number)=>'₹'+n.toLocaleString('en-IN')
export async function api(body:object){
 const {data,error}=await db.functions.invoke('api',{body})
 if(error)throw new Error((await error.context?.json?.().catch(()=>null))?.error??error.message)
 return data
}

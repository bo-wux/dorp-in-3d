// Alleen /join is veilig opnieuw te versturen met dezelfde reserveringscode.
// Een opnieuw verzonden chatbericht of actie zou twee keer kunnen aankomen.
export async function aanmeldpoging(post,gegevens,meld){
 for(let i=0;;i++){
  try{return await post('join',gegevens)}
  catch(e){
   if(e.status<500&&e.status!==408)throw e
   if(i>=2){meld('Aanmelden',e);throw e}
   await new Promise(resolve=>{
    const timer=setTimeout(verder,navigator.onLine===false?4500:i?1500:400)
    function verder(){
     clearTimeout(timer)
     window.removeEventListener('online',verder)
     resolve()
    }
    window.addEventListener('online',verder,{once:true})
   })
  }
 }
}

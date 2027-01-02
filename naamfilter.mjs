const woorden = `
 hitler pies poep kak
 kanker tyfus tiefus typhus tering klere kolere cholera pokken pestlijer pestkop
 covid corona aids ebola syfilis gonorroe chlamydia lepra tuberculose leukemie
 kut lul klootzak klote eikel hoer slet trut klojo rotzak zakkenwasser bitch fuck shit dickhead asshole
 mongool debiel idioot sukkel achterlijk flikker schoft hufter retard
 nigger nigga neger kankah kankur 
`.trim().split(/\s+/)
const verkort = s => s.replace(/(.)\1+/g,'$1')
const verboden = woorden.map(verkort)
const cijfers={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g','@':'a','$':'s'}
const normaal=s=>s.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu,'').replace(/[01345789@$]/g,c=>cijfers[c])
export function naamFout(naam){
 if(typeof naam!=='string'||!naam.trim()||!/^[\p{L}\p{N} ._-]{1,18}$/u.test(naam))
  return 'Gebruik 1 tot 18 letters, cijfers, spaties, punten, - of _.'
 const tekst=normaal(naam)
 const letters=tekst.replace(/[^a-z]/g,'')
 const compact=verkort(letters)
 if(/kk+(r|zooi)/.test(letters)||verboden.some(w=>compact.includes(w))||/(^|[^a-z])(kk|pest|hiv|tbc|dick)(?![a-z])/.test(tekst))
  return 'Deze naam is niet toegestaan. Kies een andere naam.'
}

// Chat bestaat uit zinnen. Vergelijk daarom per woord, anders sneuvelen gewone
// teksten zoals 'hoe rijd je', 'verbetering', 'kleren' en 'weiniger'.
// Dubbele letters zijn in beide patronen al samengevoegd (sukkel wordt sukel).
const overal=/hitler|poep|kanker|kankah|kankur|tyfus|tiefus|typhus|kolere|cholera|pestlijer|pestkop|covid|corona|ebola|syfilis|gonoroe|chlamydia|lepra|tuberculose|leukemie|klotzak|klojo|rotzak|zakenwaser|bitch|fuck|dickhead|ashole|mongol(?!i)|debiel|idiot|achterlijk|hufter/
const woord=/^(pies(en|t)?|kak(er|zoi|spel|weer|hofd)?|tering.*|klere(?!n).*|poken(?!d).*|aids.*|kut.*|lul(?!aby|u).*|.+lul|klote.*|eikels?|hoer(?!a|e$).*|slet(en|jes?)?|trut.*|(bul)?shit.*|sukels?|flikers?|schoft(en)?|retard(s|ed)?|niger[sz]?|nigas?|neger(s|tjes?|in)?|pest|hiv|tbc)$/
export function chatFout(bericht){
 const tekst=normaal(bericht)
 const delen=tekst.split(/[^a-z]+/)
 // Ook losse letters zoals 'k u t' of 'k.u.t' vormen samen een woord.
 const los=(tekst.match(/(?<![a-z])[a-z](?:[^a-z]+[a-z](?![a-z]))+/g)??[]).map(s=>s.replace(/[^a-z]/g,''))
 // Leestekens midden in een woord, zoals 'kan-ker'.
 const geplakt=tekst.split(/\s+/).map(s=>verkort(s.replace(/[^a-z]/g,'')))
 if(geplakt.some(s=>overal.test(s))||[...delen,...los].filter(s=>!/^nege{2,}r/.test(s)).some(s=>/^kk+(r.*|zooi.*)?$/.test(s)||overal.test(verkort(s))||woord.test(verkort(s))))
  return 'Dit bericht is niet verstuurd. Houd het netjes in de chat.'
}

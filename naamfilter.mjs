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
export function naamFout(naam){
 if(typeof naam!=='string'||!naam.trim()||!/^[\p{L}\p{N} ._-]{1,18}$/u.test(naam))
  return 'Gebruik 1 tot 18 letters, cijfers, spaties, punten, - of _.'
 const basis=naam.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
 const cijfers={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g'}
 const tekst=basis.replace(/[01345789]/g,c=>cijfers[c])
 const letters=tekst.replace(/[^a-z]/g,'')
 const compact=verkort(letters)
 if(/kk+(r|zooi)/.test(letters)||verboden.some(w=>compact.includes(w))||/(^|[^a-z])(kk|pest|hiv|tbc|dick)(?![a-z])/.test(tekst))
  return 'Deze naam is niet toegestaan. Kies een andere naam.'
}

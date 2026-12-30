// Alles in de eigen coördinaten van de auto. Waterparels en opgedroogd
// spatvuil blijven met de plaatdelen meebewegen, ook op een draaiende deur.
export const laklaag=`
 vec3 spikkel(vec2 cel){
  vec3 q=fract(cel.xyx*vec3(.113,.1089,.1013));
  q+=dot(q,q.yzx+31.7);
  return fract((q.xxy+q.yzz)*q.zyx);
 }
 void patina(vec3 p,float nat,float regen,inout vec3 kleur,inout float ruw,inout vec3 n){
  vec2 paneel=vec2(p.x+.91*p.z,p.y+.54*p.z-.43*p.x);
  float aa=length(fwidth(paneel));
  if(aa>.065)return;
  float korrel=spikkel(floor(paneel*84.)).x;
  float stof=spikkel(floor(paneel*33.)).y;
  float zoom=1.-smoothstep(.007,.055,aa);
  float spatten=1.-smoothstep(.19,.62+.16*sin(p.z*6.),p.y);
  float modder=spatten*(.21+zoom*(.39*smoothstep(.71,.91,korrel)+.16*stof));
  kleur=mix(kleur,vec3(.123,.092,.057),modder*(1.-.53*nat));
  ruw=mix(ruw,.58,modder);
  if(nat<.01||aa>.021)return;
  vec2 q=paneel*56.;
  vec3 r=spikkel(floor(q));
  vec2 d=(fract(q)-.21-.58*r.xy)*vec2(1.,.86);
  float straal=.07+.17*r.z;
  float drup=(1.-smoothstep(straal*.65,straal+.04,length(d)))*smoothstep(.23,.71,r.z)*zoom;
  drup*=nat*(.66+.34*regen)*(1.-smoothstep(.006,.021,aa));
  n=normalize(n+vec3(d*2.35*drup,0.));
  ruw=mix(ruw,.048,drup);
  kleur+=vec3(.12,.154,.17)*drup*max(0.,d.y*6.);
 }
`
// De verkeersmodellen hebben één gesloten oppervlak. Snijd de kijkstraal
// door de ruit met volumes in de cabine, zodat ook zijaanzichten kloppen.
export const cabine=`
 uniform sampler2D passagiers;
 float raakStoel(vec3 p,vec3 d,vec3 r){
  p/=r;d/=r;
  float a=dot(d,d),b=dot(p,d),k=b*b-a*(dot(p,p)-1.);
  if(k<0.)return 20.;
  float t=(-b-sqrt(k))/a;
  return t>.0?t:20.;
 }
 vec3 inzittende(vec3 p,vec3 d,vec3 blikInAuto,float hoogte,float kleur,float stuur){
  vec3 P=p-vec3(-.348,hoogte,-.064);
  vec3 bekleding=vec3(.046,.054,.072);
  float rug=raakStoel(P-vec3(.0,-.17,.23),d,vec3(.231,.34,.106));
  float steun=raakStoel(P-vec3(.0,.017,.155),d,vec3(.122,.108,.082));
  vec3 rechts=P-vec3(.696,0.,0.);
  float ander=min(raakStoel(rechts-vec3(.0,-.17,.23),d,vec3(.231,.34,.106)),
                  raakStoel(rechts-vec3(.0,.017,.155),d,vec3(.122,.108,.082)));
  float stoel=min(min(rug,steun),ander);
  // Projecteer de zittende spelmodellen onder de dichtstbijzijnde
  // kijkhoek. Kies de hoek per auto, niet per afzonderlijke pixel.
  vec3 oog=P-blikInAuto;
  float hoek=floor(atan(oog.x,-oog.z)*1.9098593+.5);
  vec2 as=vec2(sin(hoek*.52359878),-cos(hoek*.52359878));
  float t=dot(P.xz,as)/max(.001,-dot(d.xz,as));
  vec3 basis=stoel<10.?bekleding:vec3(.02,.031,.044);
  if(t<0.||t>stoel+.072||abs(d.y)>.84)return basis;
  vec3 snede=P+d*t;
  vec2 st=vec2(dot(snede.xz,vec2(as.y,-as.x))-.021*stuur,snede.y+.172)/.8+.5;
  if(any(greaterThan(abs(st-.5),vec2(.489))))return basis;
  vec2 uv=(vec2(mod(hoek,12.),floor(kleur*3.))+st)/vec2(12.,3.);
  vec4 persoon=texture2D(passagiers,uv);
  return mix(basis,persoon.rgb*mix(.31,.52,step(.34,kleur))+vec3(.009,.013,.02),persoon.a);
 }
`

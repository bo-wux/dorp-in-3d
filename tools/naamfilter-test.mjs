import assert from 'node:assert/strict'
import {chatFout,naamFout} from '../naamfilter.mjs'

for(const s of ['kut','KUUUT spel','k u t','k.u.t','k4nker','kan-ker','kánker','kan\u200bker','wat een kankerzooi','hoer','hoeren','lul','slaplul','kk','kkr spel','kkzooi',
 'teringlijer','krijg de tering','klerezooi','klootzak!','sh1t','bullshit','fucking','idioot','mongool','sukkel','eikel','nigger','nigga','neger','$hit','f u c k','flikker op','asshole','zakkenwasser','pokkenweer','retard'])
 assert.ok(chatFout(s),'moet geweigerd worden: '+s)
for(const s of ['Hallo Bo 😂 ❤️','💩','hoe rijd je zo hard?','hoera! hoeraaa','wat een verbetering','de catering','mooie kleren','weiniger reiniger','negeer hem','negeren','het licht flikkert',
 'kopies','kakelende kippen','kijk uit','ik kom eraan','is hit','lekker','lekkere auto','oké','pesten mag niet','Dick komt ook','raids','12 km, 100%','Mongolië','pokemon','Lulu','ik u te zien','a b c','ok k','schitterend','hoe-rijd',''])
 assert.equal(chatFout(s),undefined,'moet toegestaan zijn: '+s)
for(const s of ['kut','k4nker','kk','Dick','ho er','a@b',''])assert.ok(naamFout(s),s)
for(const s of ['Bo','Sam 2','Lekker','Jan-Piet'])assert.equal(naamFout(s),undefined,s)
console.log('OK: naamfilter en chatfilter')

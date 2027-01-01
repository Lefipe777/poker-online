const ranks='23456789TJQKA',labels=['Carta alta','Um par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush','Royal flush']
function five(cards){
 let v=cards.map(c=>ranks.indexOf(c[0])+2).sort((a,b)=>b-a)
 let groups=[...new Set(v)].map(n=>[v.filter(x=>x===n).length,n]).sort((a,b)=>b[0]-a[0]||b[1]-a[1])
 let [[a],[b]]=groups, f=cards.every(c=>c[1]==cards[0][1]),s=groups.length===5&&(v[0]-v[4]===4?v[0]:v.join()==='14,5,4,3,2'?5:0)
 let type=s&&f?s===14?9:8:a===4?7:a===3&&b===2?6:f?5:s?4:a===3?3:a===2?b===2?2:1:0
 return [type,...(s?[s]:groups.map(g=>g[1]))].map(x=>x.toString(16)).join('')
}
export function score(c){
 if(c.length===5)return five(c)
 return c.map((_,i)=>score(c.filter((_,j)=>i!==j))).sort().pop()
}
const random=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n)
export const code=()=>Array.from({length:7},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random(32)]).join('')
const requireOk=(ok,msg='Jogada indisponível')=>{if(!ok)throw Error(msg)}
function checkedPhoto(value){
 if(!value)return ''
 requireOk(typeof value==='string'&&value.length<=20000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value),'Escolha outra foto')
 return value
}
function add(g,id,name,bot=false,photo=''){
 requireOk(g.p.length<7,'Mesa cheia')
 name=String(name||'').trim().slice(0,15)||'Visitante'
 requireOk(!g.p.some(p=>p.name===name),'Escolha outro apelido')
 g.p.push({id,name,bot,photo:checkedPhoto(photo),chips:g.cfg?.stack??0,h:[],bet:0,total:0,out:true})
}
export function create(id,d){
 if(d.mode==='mystery'){
  let game={kind:'mystery',hand:0,points:0,narrator:0,closed:false,p:[],deck:[],version:0}
  add(game,id,d.name,false,d.photo);return game
 }
 let g={cfg:{stack:1000,sb:10,bb:20,seconds:45,powers:2,unlock:3},p:[],mode:d.mode==='magic',hand:0,board:[],log:[],dealer:-1,stage:'Sala',turn:-1,version:0}
 add(g,id,d.name,false,d.photo)
 if(d.solo){for(let i=0;i<3;i++)bot(g);start(g)}
 return g
}
function bot(g){
 let n=['Lua','Max','Zig','Nina','Rex','Bia','Tom','Jo'].find(n=>!g.p.some(p=>p.name===n))
 add(g,crypto.randomUUID(),n,true)
}
const live=p=>!p.out,active=p=>live(p)&&p.chips>0
function next(g,i,test){
 for(let n=1;n<=g.p.length;n++){let j=(i+n)%g.p.length;if(test(g.p[j]))return j}
 return -1
}
function pay(p,n){n=Math.min(n,p.chips);p.bet+=n;p.total+=n;p.chips-=n}
function dealPowers(g,p){
 if(!g.mode)return []
 if(!p.schedule?.length){
  p.schedule=[0,0,0,1,1,2]
  p.energy=2
 }
 const offered=Math.min(p.schedule.splice(random(p.schedule.length),1)[0],g.cfg.powers)
 const pool=[0,2,3,4,5,6,7,8]
 return Array.from({length:offered},()=>pool.splice(random(pool.length),1)[0])
}
function start(g){
 requireOk(g.p.length>=2,'Adicione mais um jogador')
 g.result=null;g.hand++;g.log=[];g.board=[];g.deck=Array.from('SHDC').flatMap(s=>Array.from(ranks,r=>r+s))
 for(let i=51;i;i--){let j=random(i+1);[g.deck[i],g.deck[j]]=[g.deck[j],g.deck[i]]}
 g.dealer=next(g,g.dealer,()=>true)
 for(let p of g.p){
 if(!p.chips){p.chips=g.cfg.stack;g.log.push(p.name+' voltou com '+g.cfg.stack+' fichas')}
 Object.assign(p,{h:[g.deck.pop(),g.deck.pop()],bet:0,total:0,out:false,acted:null,powers:dealPowers(g,p),decision:false,shield:false,info:"",peek:'',action:'',won:0,show:false})}
 let sb=g.p.length===2?g.dealer:next(g,g.dealer,live),bb=next(g,sb,live)
 g.sb=sb;g.bb=bb;pay(g.p[sb],g.cfg.sb);pay(g.p[bb],g.cfg.bb)
 g.stage='Pré-flop';g.high=g.min=g.cfg.bb;g.turn=bb;advance(g);clock(g)
}
function advance(g){
 while(true){
 let left=g.p.filter(live),can=left.filter(active)
 if(left.length===1)return finish(g)
 let j=next(g,g.turn,p=>active(p)&&(p.bet<g.high||p.acted===null))
 if(j>=0&&(can.length>1||g.p[j].bet<Math.max(...left.map(p=>p.bet)))){g.turn=j;return}
 if(g.board.length===5)return finish(g)
 g.board.push(...Array.from({length:g.board.length?1:3},()=>g.deck.pop()))
 g.stage=['Flop','Turn','River'][g.board.length-3];g.high=0;g.min=g.cfg.bb;g.turn=g.dealer
 for(let p of g.p){p.bet=0;p.acted=null;p.peek='';if(!p.out)p.action=''}
 }
}
function finish(g){
 let left=g.p.filter(live),order=g.p.slice(g.dealer+1).concat(g.p.slice(0,g.dealer+1))
 g.result={pots:[],winners:[],contested:left.length>1,until:Date.now()+10000}
 for(let p of g.p)p.refund=0
 for(let p of left)p.rank=left.length>1?score([...p.h,...g.board]):'0'
 let prev=0
 for(let t of [...new Set(g.p.map(p=>p.total))].sort((a,b)=>a-b)){
 if(!t)continue
 let all=order.filter(p=>p.total>=t),amount=(t-prev)*all.length;prev=t
 let eligible=left.length===1?left:all.filter(live)
 if(!eligible.length||(all.length===1&&live(all[0]))){for(let p of all){p.refund+=amount/all.length;p.chips+=amount/all.length}continue}
 let best=eligible.map(p=>p.rank).sort().pop(),wins=eligible.filter(p=>p.rank===best)
 let ids=wins.map(p=>p.name)
 let last=g.result.pots.at(-1)
 if(last&&last.eligible===eligible.map(p=>g.p.indexOf(p)).join(','))last.amount+=amount
 else g.result.pots.push({amount,names:ids,eligible:eligible.map(p=>g.p.indexOf(p)).join(',')})
 wins.forEach((p,i)=>{let n=Math.floor(amount/wins.length)+(i<amount%wins.length?1:0);p.chips+=n;p.won+=n})
 }
 for(let p of g.p){
  p.show=!!(p.won&&left.length>1)
  p.decision=!!(p.show||p.bot||p.departed)
  if(p.won)g.result.winners.push({name:p.name,won:p.won,net:p.won+p.refund-p.total,label:p.show?describe([...p.h,...g.board]).label:''})
 }
 g.result.winners.sort((a,b)=>b.won-a.won)
 g.result.total=g.result.pots.reduce((v,p)=>v+p.amount,0)
 g.turn=-1;g.stage='Resultado'
 clearSeats(g)
}
function clearSeats(g){
 const old=g.p
 if(!old.some(p=>p.departed))return
 let dealer=g.dealer
 if(dealer>=0&&old[dealer]?.departed){
  for(let n=0;n<old.length;n++){dealer=(dealer+old.length-1)%old.length;if(!old[dealer].departed)break}
 }
 const left=old.filter(p=>!p.departed)
 const first=left.findIndex(p=>!p.bot)
 g.p=first<0?[]:left.slice(first).concat(left.slice(0,first))
 g.dealer=g.p.indexOf(old[dealer]);g.sb=g.p.indexOf(old[g.sb]);g.bb=g.p.indexOf(old[g.bb])
}
function leavePoker(g,me){
 me.departed=true;me.photo='';me.id=null;me.decision=true
 if(g.turn<0){clearSeats(g);return}
 if(!g.p.some(p=>!p.bot&&!p.departed)){g.p=[];g.turn=-1;return}
 const acting=g.p[g.turn]
 if(active(me)){
  me.out=true;me.action='Saiu';g.log.push(me.name+' saiu da mesa')
  if(acting!==me)g.turn=(g.turn+g.p.length-1)%g.p.length
  advance(g)
  if(g.p[g.turn]!==acting)clock(g)
 }
}
function waiting(g){
 return g.result&&Date.now()<g.result.until&&g.p.some(p=>p.h.length&&!p.decision)
}
function limits(g,p){
 let max=p.chips+p.bet,min=Math.min(max,g.high+g.min)
 return {max,min,call:Math.min(p.chips,g.high-p.bet),raise:max>g.high&&(p.acted===null||g.high-p.acted>=g.min)&&g.p.filter(active).length>1}
}
function play(g,p,d){
 let {max,min,call,raise}=limits(g,p)
 if(d.op==='power'){
 requireOk(g.board.length>=g.cfg.unlock,'Os poderes ainda estão bloqueados')
 const token=d.n===1?0:d.n
 requireOk(g.mode&&p.energy>0&&p.powers.includes(token),'Você não tem esse poder disponível')
 if(d.n===4){p.h=[g.deck.splice(-6,1)[0],g.deck.splice(-6,1)[0]]}
 else if(d.n===5&&g.board.length===5){
 let q=g.p[d.target];requireOk(q&&q!==p&&live(q)&&!q.shield)
 p.info=q.name+' · Naipes '+q.h.map(c=>({H:'♥',S:'♠',D:'♦',C:'♣'})[c[1]]).join(' ')
 }
 else if(d.n===5){p.info=(g.board.length===4?'Naipe do river · ':'Próximos naipes · ')+[-1,-2].slice(0,5-g.board.length).map(i=>({H:'♥',S:'♠',D:'♦',C:'♣'})[g.deck.at(i)[1]]).join(' ')}
 else if(d.n===6){p.shield=true}
 else if(d.n===7){g.deadline+=30000}
 else if(d.n===8){let q=g.p[d.target];requireOk(q&&q!==p&&live(q)&&!q.shield);p.info=q.name+' · '+(q.h[0][0]===q.h[1][0]?'par na mão':q.h[0][1]===q.h[1][1]?'mesmo naipe':'valores e naipes diferentes')}
 else if(d.n===2){
 if(g.board.length<5)p.peek=g.deck.at(-1)
 else {let q=g.p[d.target];requireOk(q&&q!==p&&live(q)&&!q.shield);p.info=q.name+' · '+describe([...q.h,...g.board]).label.split(' · ')[0]}
 }
 else if(d.n===3){let q=g.p[d.target];requireOk(q&&q!==p&&live(q)&&!q.shield);p.peek=q.name+' · '+q.h[random(2)]}
 else{requireOk([0,1].includes(d.n));p.h[d.n]=g.deck.splice(-6,1)[0]}
 p.energy--;p.powers.splice(p.powers.indexOf(token),1);g.log.push(p.name+' usou '+['Troca','Troca','Visão','Espião','Renovação','Prisma','Escudo','Tempo extra','Radar'][d.n]);return
 }
 if(d.op==='fold'){p.out=true;p.action='Desistiu'}
 else if(d.op==='call'){pay(p,call);p.action=call?'Pagou '+call:'Mesa'}
 else{requireOk(d.op==='raise'&&raise&&Number.isInteger(d.n)&&d.n>=min&&d.n<=max)
 g.min=Math.max(g.min,d.n-g.high);g.high=d.n;pay(p,d.n-p.bet);p.action='Aumentou para '+d.n}
 p.acted=g.high;g.log.push(p.name+' · '+p.action);advance(g)
}
function clock(g){g.due=Date.now()+1200;g.deadline=Date.now()+g.cfg.seconds*1000}
export function processMove(g,id,d){
 if(g.kind==='mystery')return mysteryMove(g,id,d)
 let me=g.p.find(p=>p.id===id),host=me===g.p[0],idle=g.turn===-1
 if(!me){requireOk(d.op==='join','Entre novamente');requireOk(idle,'Mão em andamento. Entre no intervalo.');add(g,id,d.name,false,d.photo)}
 else if(d.op==='leave'){leavePoker(g,me);return true}
 else if(d.op==='reveal'||d.op==='hide'){
 requireOk(idle&&g.result&&me.h.length&&!me.decision&&g.hand===d.hand&&Date.now()<g.result.until,'Escolha encerrada')
 me.decision=true;me.show=d.op==='reveal'
 if(me.show)g.log.push(me.name+' mostrou as cartas')
 return true
 }
 else if(!idle&&!g.p[g.turn].bot&&Date.now()>=g.deadline){
 let p=g.p[g.turn];play(g,p,{op:g.high>p.bet?'fold':'call'});clock(g);return true
 }
 else if(d.op==='photo'||(d.op==='join'&&d.photo)){me.photo=checkedPhoto(d.photo);return true}
 else if(d.op==='react'){if(!['😂','🔥','🤡','😎','💀','👏'].includes(d.emoji))return false;me.emoji=d.emoji;me.time=Date.now();return true}
 else if(d.op==='tick'){
 let p=g.p[g.turn];if(!p?.bot||Date.now()<g.due)return false
 let {raise,call,min}=limits(g,p),strong=p.h[0][0]===p.h[1][0]||g.board.some(c=>p.h.some(x=>x[0]===c[0]))
 const canUse=p.powers.filter(n=>n===6||(!strong&&(n===0||n===4)))
 if(p.energy&&g.board.length>=g.cfg.unlock&&canUse.length&&random(3)===0){
 const n=canUse[random(canUse.length)]
 play(g,p,{op:'power',n:n===0?(ranks.indexOf(p.h[0][0])<ranks.indexOf(p.h[1][0])?0:1):n})
 }
 else play(g,p,raise&&g.high<=3*g.cfg.bb&&random(100)<(strong?34:9)?{op:'raise',n:min}:{op:call>g.cfg.bb&&!strong&&random(100)<55?'fold':'call'})
 }
 else if(d.op==='join'||d.op==='poll')return false

 else if(idle&&host){
 if(d.op==='powerSettings'){
 requireOk(g.mode&&[1,2].includes(d.powers));requireOk([3,4].includes(d.unlock));g.cfg.powers=d.powers;g.cfg.unlock=d.unlock
 }else if(d.op==='settings'){
 requireOk(!g.hand)
 let {stack,sb,bb,seconds}=d
 requireOk([stack,sb,bb,seconds].every(Number.isInteger)&&stack>=100&&stack<=10000&&bb>=5&&bb<=500&&sb>0&&sb<bb&&bb<stack&&seconds>=15&&seconds<=90,'Confira os valores. Small < big < fichas iniciais.')
 const powers=d.powers??g.cfg.powers
 requireOk([1,2].includes(powers),'Quantidade de poderes inválida')
 const unlock=d.unlock??g.cfg.unlock;requireOk([3,4].includes(unlock));g.cfg={stack,sb,bb,seconds,powers,unlock};for(let p of g.p)p.chips=stack
 }else if(d.op==='bot')bot(g)
 else if(d.op==='remove'){requireOk(g.p[d.n]?.bot);g.p.splice(d.n,1)}
 else if(d.op==='start'){requireOk(!waiting(g),'Aguarde a decisão sobre as cartas');start(g)}
 else requireOk(false)
 }else{requireOk(g.p[g.turn]===me&&d.version===g.version,'A vez mudou');play(g,me,d)}
 if(d.op!=='power')clock(g);return true
}
export function view(g,id){
 if(g.kind==='mystery')return mysteryView(g,id)
 let i=g.p.findIndex(p=>p.id===id);requireOk(i>=0,'Entre novamente')
 let {stage,hand,mode,board,log,turn,dealer,version}=g
 return {result:g.result,cfg:g.cfg,sb:g.sb,bb:g.bb,deadline:g.deadline,now:Date.now(),due:g.due,stage,hand,mode,board,log:log.slice(-12),turn,dealer,version,i,pot:g.p.reduce((s,p)=>s+p.total,0),limits:i===turn?limits(g,g.p[i]):{},p:g.p.map(({id,h,peek,rank,info,powers,schedule,energy,...p},j)=>({...p,powers:i===j?powers:undefined,energy:i===j?energy:undefined,remaining:i===j?schedule?.length:undefined,h:i===j||p.show?h:h.map(()=>'?'),info:i===j?info:'',peek:i===j?peek:'',...((p.show||i===j)&&h.length?describe([...h,...board]):{label:'',best:[],hits:[]})}))}
}


export function describe(cards){
 let best=[],high=''
 function choose(c,i){
 if(c.length===5){let v=five(c);if(v>high){high=v;best=c}return}
 for(let j=i;j<cards.length;j++)choose([...c,cards[j]],j+1)
 }
 if(cards.length<5){best=cards;high=cards[0][0]===cards[1][0]?'1':'0'}
 else choose([],0)
 let type=Number(high[0]),hits=type===0?[best.slice().sort((a,b)=>ranks.indexOf(b[0])-ranks.indexOf(a[0]))[0]]:[1,2,3,7].includes(type)?best.filter(c=>best.some(x=>x!==c&&x[0]===c[0])):best
 let values=[...new Set(hits.map(c=>c[0]))].sort((a,b)=>hits.filter(x=>x[0]===b).length-hits.filter(x=>x[0]===a).length||ranks.indexOf(b)-ranks.indexOf(a))
 let label=labels[type]+([0,1,2,3,6,7].includes(type)?' · '+values.map(v=>v==='T'?'10':v).join(' + '):'')
 return {best,hits,label}
}

// Última Luz — o texto da solução só sai do servidor para o narrador ou na revelação.
const mysteries=[
 ['O último aplauso','Fácil','Na gravação da formatura, a turma inteira aplaude. Sete minutos depois, ouvem-se os mesmos aplausos, até a mesma tosse. Dessa vez, o auditório está vazio. O vídeo não foi editado. O que aconteceu?',
 'O segundo som também foi ouvido por quem estava nos bastidores.','Havia duas telas no evento e uma delas estava atrasada.',
 'Uma TV nos bastidores transmitia a cerimônia com sete minutos de atraso. Quando a equipe abriu a porta para retirar o equipamento, o microfone ainda ligado captou os aplausos da transmissão. A câmera continuava filmando o auditório vazio.'],
 ['O quarto 306','Médio','À meia-noite, a recepcionista de um hotel recebeu uma chamada do quarto 306. Ouviu a própria voz dizendo “Boa noite” antes de abrir a boca. Desligou e correu para avisar os hóspedes. O que estava acontecendo?',
 'A voz vinha de uma gravação antiga.','A gravação normalmente continuava com instruções para sair do prédio.',
 'Era a voz que ela gravara para o sistema de evacuação. Um hóspede ligou ao ouvir o aviso no corredor do terceiro andar. A recepcionista reconheceu o começo da gravação e percebeu que o alarme não estava tocando no térreo. Correu para avisar quem estava ali.'],
 ['O desaparecimento de Nina','Fácil','O dono de um bar procurava Nina havia três dias. Ao ouvir um cliente pedir uma música, ele trancou o caixa, atravessou a rua e voltou com Nina no colo. O cliente nunca a tinha visto.',
 'O cliente ouviu a música antes de entrar no bar.','A melodia durava só quatro segundos e terminava com um assobio desafinado.',
 'Nina era uma calopsita que imitava a vinheta do bar, incluindo um erro no último assobio. O cliente tentou pedir a música assobiando o que ouvira na banca em frente. O dono reconheceu o erro e encontrou a ave na banca.'],
 ['O reflexo de terça','Difícil','Uma foto tirada no sábado mostra a vitrine de uma padaria. No vidro aparece, de trás para frente, a manchete exata de um jornal que só circularia na terça. A foto é autêntica. Por que ninguém ficou surpreso?',
 'Não houve previsão de uma notícia futura.','O que aparece no vidro não é uma página de jornal. Pense no prédio em frente.',
 'Em frente ficava a gráfica de um jornal de bairro. A edição especial de aniversário, com manchete comemorativa, já estava pronta. A gráfica exibiu uma faixa com a manchete na fachada e o vidro da padaria refletiu a faixa.'],
 ['Silêncio no andar de cima','Médio','Durante meses, Caio ouviu passos sobre o teto às 23h. Mora no último andar. Na primeira noite de silêncio, pediu ao porteiro que verificasse o apartamento térreo. Ele estava certo em se preocupar.',
 'Os passos eram de uma pessoa, mas ela não pisava no teto.','A ligação entre os dois apartamentos era eletrônica. Caio cuidava de alguém.',
 'Caio instalou, com permissão do avô, uma babá eletrônica no térreo e deixou o receptor numa prateleira junto ao teto. Sempre ouvia o avô caminhar até a cozinha às 23h para tomar água. Naquela noite o aparelho funcionava, mas o avô havia caído e precisava de ajuda.'],
 ['O quadro roubado','Médio','O alarme da galeria disparou quando uma mulher saiu com um quadro debaixo do braço. A câmera prova que ela entrou com o mesmo quadro. Ainda assim, ela roubou uma obra da exposição. Como?',
 'A moldura que saiu era exatamente a mesma que entrou.','O que ela trouxe servia para esconder algo muito fino.',
 'Ela entrou com um quadro próprio. Durante a exposição de gravuras, escondeu uma folha original da galeria entre o fundo removível e a imagem do seu quadro. A etiqueta de segurança na gravura acionou o alarme.'],
 ['A corrida impossível','Fácil','Davi cruzou a linha de chegada dez minutos antes do vencedor. Usava o número oficial, completou todo o percurso e não foi desclassificado. Mesmo assim, ficou em segundo na mesma prova.',
 'Os dois largaram em horários diferentes.','O número de peito guardava mais informações do que parecia.',
 'A corrida tinha largadas em ondas e classificação pelo tempo de chip. Davi largou quinze minutos antes do vencedor e chegou dez minutos antes. Seu tempo líquido foi cinco minutos maior.'],
 ['A última sessão','Médio','O filme terminou, o público saiu e as luzes se acenderam. A câmera de segurança mostrava todas as poltronas vazias. Mesmo assim, o lanterninha contou os copos e foi procurar uma pessoa. Por quê?',
 'Importava a posição dos copos, não o número de ingressos.','Os funcionários do cinema tinham combinado um pedido de ajuda discreto.',
 'Naquela sala, três copos empilhados de cabeça para baixo no último assento eram o sinal de que um colega precisava de ajuda na saída de emergência, fora do alcance da câmera. O lanterninha achou a colega presa do outro lado da porta emperrada.'],
 ['Dois cafés para ninguém','Fácil','Toda manhã, Lia coloca dois cafés quentes em uma mesa vazia, espera cinco minutos e joga os dois fora. Quando um deles permanece quente por mais tempo, ela manda cancelar a produção do dia.',
 'Lia não trabalha numa cafeteria.','O que está sendo comparado é o recipiente. Um dos dois é sempre o mesmo.',
 'Lia controla a qualidade numa fábrica de copos térmicos. Compara uma amostra do lote com um copo de referência. Quando o café da referência fica muito mais quente que o da amostra, o lote falhou no isolamento e a linha é interrompida.'],
 ['O ladrão de sombras','Difícil','Um vigia percebeu que uma estátua tinha sido roubada sem olhar para ela. Na parede ainda via a sombra perfeita da estátua. Foi justamente isso que o convenceu a chamar a polícia.',
 'A sombra tinha o contorno correto, mas não mudou quando deveria.','O vigia estava fazendo uma ronda com uma lanterna.',
 'Os ladrões projetaram na parede uma silhueta fixa para enganar a câmera. Ao passar a lanterna pela posição habitual da estátua, o vigia não viu a segunda sombra móvel que sempre aparecia durante a ronda. A peça já não estava lá.']
]
function mysteryMove(g,id,d){
 const me=g.p.find(p=>p.id===id),narrator=g.p[g.narrator]===me
 if(!me){requireOk(d.op==='join'&&g.p.length,'Sala indisponível');add(g,id,d.name,false,d.photo);return true}
 if(d.op==='tick'||d.op==='poll')return false
 if(d.op==='join'&&!d.photo)return false
 if(d.op==='photo'||d.op==='join'){me.photo=checkedPhoto(d.photo);return true}
 if(d.op==='leave'){
  const idx=g.p.indexOf(me)
  g.p.splice(idx,1)
  if(idx<g.narrator)g.narrator--
  if(g.narrator>=g.p.length)g.narrator=0
  if(narrator)for(const p of g.p)p.vote=false
  return true
 }
 requireOk(d.hand===g.hand,'O caso mudou')
 if(d.op==='begin'){
  requireOk(g.p[0]===me&&(!g.hand||g.closed))
  requireOk(g.p.length>=2,'Convide pelo menos mais uma pessoa')
  if(!g.deck.length)g.deck=mysteries.map((_,i)=>i)
  let j=random(g.deck.length)
  if(g.deck.length>1&&g.deck[j]===g.caseId)j=(j+1)%g.deck.length
  g.caseId=g.deck.splice(j,1)[0]
  g.narrator=g.hand?(g.narrator+1)%g.p.length:0
  g.hand++;g.hints=0;g.closed=false;g.gained=0
  for(let p of g.p)p.vote=false
 }else{
  requireOk(g.hand&&!g.closed)
  if(d.op==='vote'){requireOk(!narrator&&g.hints<2);me.vote=!me.vote}
  else if(d.op==='hint'){requireOk(narrator&&g.hints<2&&d.step===g.hints);g.hints++;for(let p of g.p)p.vote=false}
  else if(d.op==='solve'){requireOk(narrator&&typeof d.solved==='boolean');g.closed=true;g.gained=d.solved?3-g.hints:0;g.points+=g.gained}
  else requireOk(false)
 }
 return true
}
function mysteryView(g,id){
 let i=g.p.findIndex(p=>p.id===id);requireOk(i>=0,'Entre novamente')
 let {hand,narrator,version,closed,points,gained,hints}=g
 const [title,difficulty,story,h1,h2,solution]=mysteries[g.caseId]||[]
 return {kind:'mystery',now:Date.now(),turn:-1,hand,narrator,version,closed,points,gained,hints,i,title,difficulty,story,clues:[h1,h2].slice(0,hints),solution:closed||narrator===i?solution:undefined,p:g.p.map(({name,photo,vote})=>({name,photo,vote:!!vote}))}
}


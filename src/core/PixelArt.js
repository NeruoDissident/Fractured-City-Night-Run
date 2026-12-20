// Original 32px sprites. Cache only immutable artwork, never simulation state.
const ink='#0a111d', rim='#98adba', steel='#536778', shade='#2a384b', mint='#59ffdc', gold='#ffbd5a', red='#ff595d';
const atlas=new Map();
function sprite(key, paint) {
    if (!atlas.has(key)) {
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=32;
        const ctx=canvas.getContext('2d');
        const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
        const box=(x,y,w,h,color,edge=rim)=>{
            rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,color);
            rect(x+1,y+1,w-2,1,edge);rect(x+1,y+2,1,h-3,'#ffffff25');
            rect(x+2,y+h-3,w-3,2,'#0004');
        };
        paint(rect,box);
        atlas.set(key,canvas);
    }
    return atlas.get(key);
}
function terrain(t,mask,v) {
    const name=t.name||'';
    return sprite('ground:'+name+':'+mask+':'+v,(r,b)=>{
        let seed=(v+9)*3271;
        const rand=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
        const water=t.isWater, grass=/Grass|Brush|Tree/.test(name);
        const road=/Road|Street|Asphalt|Alley|Parking|Lane/.test(name);
        const base=water?'#17445b':grass?'#314239':/Dirt|Mud|Sand|Dock/.test(name)?'#55453e':
            /Neon|Carpet/.test(name)?'#463553':road?'#263142':t.isExterior?'#3b4550':'#414c5b';
        r(0,0,32,32,base);
        if(!road&&!grass&&!water){
            r(0,0,32,1,'#0c152565');r(0,0,1,32,'#0c152555');r(1,1,30,1,'#ffffff12');
            if(/Tile|Shop|Bathroom/.test(name)){r(16,0,1,32,shade);r(0,16,32,1,shade)}
            if(/Grating|Underpass/.test(name))for(let x=3;x<31;x+=4)r(x,3,2,26,ink);
        }
        for(let i=0;i<37;i++)r(rand(32),rand(32),rand(water?14:4)+1,1,rand(2)?'#ffffff12':'#0002');
        if(v===3&&!water)for(let i=0;i<9;i++)r(3+i*2,16+Math.floor(i/2)+rand(2),3,1,'#131c28aa');
        if(grass)for(let i=0;i<18;i++)r(rand(32),rand(32),2,rand(5)+2,rand(2)?'#789250':'#476346');
        if(/Lane|Hazard/.test(name))for(let x=0;x<32;x+=8)r(x,14,6,4,'#c7994b');
        if(t.isWall){
            const face=/Brick/.test(name)?'#8f5449':/Neon/.test(name)?'#794888':'#526278';
            r(0,0,32,32,ink);
            const left=mask&2?0:2,right=mask&8?32:30,foot=mask&4?32:19;
            r(left,0,right-left,foot,face);r(left+2,3,right-left-4,foot-5,'#ffffff18');
            if(!(mask&1)){r(left,0,right-left,2,ink);r(left,2,right-left,2,rim)}
            if(!(mask&4)){
                r(left,18,right-left,2,rim);r(left,20,right-left,9,shade);
                for(let i=0;i<3;i++)r(3+i*10,21,8,6,face);
                r(0,27,32,2,'#0006');
                if(v===2||/Neon/.test(name))r(5,21,22,2,/Neon/.test(name)?'#ff60b7':gold);
            }
            for(let x of [4,26])r(x,6,2,2,shade);
            if(v===1)for(let i=0;i<4;i++)r(9,5+i*3,14,2,shade);
        }else if(/Fence/.test(name)){
            for(let x=0;x<32;x+=2)for(let y=0;y<18;y+=8){r(x,8+y+x%8,2,2,steel);r(x,8+y+6-x%8,2,2,steel)}
            r(0,6,32,2,rim);r(0,26,32,2,steel);b(1,4,5,26,steel);
        }else if(/Glass|Window/.test(name)){
            b(0,6,32,21,'#285575');r(3,9,26,2,'#7ce1ed');r(15,7,2,19,ink);
            for(let i=0;i<8;i++)r(11-i,10+i,2,1,'#89cee1');
        }else if(t.isStaircase||t.isSiteExit){
            b(2,2,28,28,ink,t.isSiteExit?mint:gold);
            if(t.isSiteExit){r(6,15,18,3,mint);for(let i=0;i<7;i++)r(17+i,9+i,3,15-2*i,mint)}
            else for(let i=0;i<6;i++)r(5+i,5+(t.canAscend?i:5-i)*4,22-i*2,3,i===0?gold:rim);
        }else if(/Tree|Brush/.test(name)){
            r(14,14,5,16,'#896443');for(let i=0;i<19;i++)b(rand(21),rand(15),11,10,'#346049','#88a756');
        }else if(/Pipe/.test(name)){b(0,10,32,13,'#98654b');b(9,8,6,17,steel)}
        else if(/Barricade/.test(name)){b(2,7,28,18,shade);for(let i=0;i<6;i++)r(3+i*4,12,3,8,gold)}
        else if(t.blocked&&!t.worldObjectId&&!/Door/.test(name))for(let i=0;i<10;i++)b(rand(23),rand(24),9,8,steel);
    });
}

function prop(o) {
    const k=o.type==='door'?'door':o.furnitureType;
    const {open,locked,searched}=o.state;
    const broken=o.isDestroyed();
    return sprite(['prop',k,open,locked,searched,broken].join('/'),(r,b)=>{
        r(3,24,27,7,'#090d1799');
        if(broken){for(let i=0;i<5;i++)b(2+i*5,9+(i*7)%12,6,9,steel);return}
        const wood='#956244',edge='#d8a471';
        if(k==='door'){
            b(1,2,5,28,steel);b(26,2,5,28,steel);
            if(open){b(5,2,5,20,wood);r(10,26,16,2,mint)}
            else{b(5,3,22,27,wood,edge);b(8,6,16,8,shade);r(10,8,12,2,'#71949c');b(19,16,6,7,ink);r(20,18,4,3,locked?red:gold)}
        }else if(['bed','couch','chair'].includes(k)){
            const bed=k==='bed',x=k==='chair'?6:2;
            b(x,4,32-2*x,25,'#526480');b(x+2,6,28-2*x,8,bed?'#c0bbaa':'#7a5d63');
            b(x+2,14,28-2*x,12,bed?'#377374':'#915f58');r(x+4,16,24-2*x,2,bed?'#69a79b':'#bf8271');
            if(!bed){b(x-1,12,5,15,wood);b(28-x,12,5,15,wood)}
        }else if(['table','counter','workbench','terminal'].includes(k)){
            b(4,14,5,15,shade);b(23,14,5,15,shade);b(1,6,30,17,wood,edge);r(3,12,26,1,'#653f34');
            if(k==='terminal'){b(6,2,20,14,ink);r(8,5,16,7,'#15767b');r(9,6,11,1,mint);r(9,9,6,1,mint);b(9,16,14,4,steel)}
            if(k==='workbench'){b(4,8,9,10,steel);r(17,13,10,3,gold);r(23,10,3,8,rim)}
        }else if(['stove','sink','toilet','shower'].includes(k)){
            b(4,3,24,26,rim);b(7,6,18,17,shade);
            if(k==='stove'){for(let x of [9,17])for(let y of [8,15])b(x,y,6,6,ink,red)}
            else{b(9,8,14,13,'#548799');r(14,4,4,8,'#e0eef0');r(12,23,8,2,steel)}
        }else if(k==='stash'||k==='crate'){
            b(2,7,28,22,k==='stash'?'#23675f':wood,edge);r(3,16,26,2,ink);
            for(let x of [6,23])b(x,7,4,22,steel);b(12,14,8,7,k==='stash'?mint:gold);
        }else{
            b(4,2,24,27,k==='dresser'?wood:steel);b(6,5,20,22,shade);
            if(k==='locker'){for(let i=0;i<4;i++)r(10,8+3*i,12,1,ink);r(20,19,3,5,rim)}
            else for(let i=0;i<3;i++){
                const y=5+i*7;
                if(k==='shelf'){for(let j=0;j<4;j++)r(8+4*j,y+1,3,5,[gold,steel,'#b46057','#70ada6'][(i+j)%4]);r(7,y+6,18,1,rim)}
                else{b(6,y,20,8,k==='filing_cabinet'?steel:wood);r(13,y+3,6,2,rim)}
            }
        }
        if(o.isContainer){r(23,3,6,5,ink);r(24,4,4,3,searched?steel:gold)}
    });
}

function loot(item){
    const name=(item.name||'').toLowerCase();
    const kind=['water|drink|bottle|canteen','med|bandage|pain|antiseptic','knife|shiv|blade|sword','food|can|ration|bar|fruit','coat|jacket|shirt|vest','pack|bag','light|torch|battery','hammer|wrench|tool|axe','wire|cable|rope','gun|rifle|pistol','book|paper|note'].findIndex(re=>new RegExp(re).test(name));
    return sprite('loot'+kind,(r,b)=>{
        r(6,23,21,4,'#080c19aa');
        switch(kind){
            case 0:b(10,10,12,16,'#318abd');b(12,6,8,6,steel);r(12,14,8,5,'#99e5ff');break;
            case 1:b(6,9,20,16,'#d9d4bb');r(14,11,4,12,red);r(10,15,12,4,red);break;
            case 2:for(let i=0;i<17;i++)r(6+i,23-i,4,4,i<6?gold:'#c6eaff');r(9,16,10,2,steel);break;
            case 3:b(9,8,14,18,'#b35540');r(10,14,12,5,gold);r(10,22,12,2,rim);break;
            case 4:b(5,9,22,11,'#a56f44');b(10,9,12,17,'#936045');r(15,10,2,14,ink);break;
            case 5:b(8,6,16,21,'#6e8753');b(10,14,12,10,'#af9c62');break;
            case 6:b(12,9,8,17,steel);b(9,6,14,9,shade);r(11,7,10,3,'#fff8b5');break;
            case 7:b(13,9,6,18,'#bd804c');b(6,6,20,9,rim);break;
            case 8:for(let i=0;i<3;i++)b(7+i*2,8+i*2,18-i*4,16-i*4,shade,gold);break;
            case 9:b(5,10,23,8,steel);b(8,16,8,10,shade);break;
            case 10:b(9,6,15,20,'#d4c9a1');for(let i=0;i<4;i++)r(12,10+i*3,9,1,steel);break;
            default:b(6,13,19,12,'#805e43',gold);b(10,9,13,6,steel);r(14,14,3,10,gold);
        }
        r(24,4,2,6,'#fff6ad');r(22,6,6,2,'#fff6ad');
    });
}
export function itemIcon(item){
    const img=loot(item);
    img.url ??= img.toDataURL();
    return '<img alt="" width="24" height="24" style="vertical-align:middle;image-rendering:pixelated" src="'+img.url+'">';
}

// Boots, shoulders and visor move independently in each pose.
function actor(role,dir,step,rise,swing,hurt){
    return sprite([role,dir,step,rise,swing,hurt].join(':'),(r,b)=>{
        const hero=role==='runner', side=dir==='east'||dir==='west',back=dir==='north';
        const accent=hurt?'#fff':hero?mint:role==='raider'?red:gold;
        const cloth=hero?'#29767e':role==='raider'?'#983744':'#9d6b3f';
        const hood=hero?'#ced8ce':role==='raider'?'#b54b42':'#cf9851';
        const h=rise+(step?0:1), x=side?2:0;
        for(const s of [-1,1]){
            const foot=side?16+s*(2+step*4):16+s*4;
            const y=side?0:s*step*2;
            b(foot-3,20+y,6,9,shade,steel);b(foot-3,26+y,7,4,ink,steel);
        }
        b(8+x,11+h,16-x*2,13,cloth,accent);
        r(10+x,19+h,12-x*2,3,ink);r(14,19+h,4,2,gold);
        for(const s of [-1,1]){
            const arm=16+s*(9-x)+(side?s*step*3:0);
            const y=12+h+s*step;
            b(arm-3,y,6,10,cloth,hood);b(arm-3,y+7,6,5,shade,steel);
        }
        if(back||side){b(side?5:10,12+h,side?8:12,12,'#624a3d','#bc8b62');r(side?6:11,17+h,side?6:10,2,gold)}
        else{r(12,14+h,8,4,shade);r(13,15+h,4,1,accent)}
        b(9+x,2+h,14,12,cloth,hood);r(11+x,1+h,10,3,ink);r(12+x,2+h,8,3,hood);
        r(10+x,4+h,12,3,hood);r(11+x,7+h,10,4,back?steel:ink);
        if(!back){r(12+x*2,8+h,side?7:9,2,accent);r(14+x,11+h,5,2,shade)}
        r(10+x,13+h,12,2,accent);
        if(swing){b(20,14,11,6,cloth);for(let i=0;i<10;i++)r(20+i,15-i,3,2,'#f6f1cf')}
    });
}
export function actorPortrait(npc){
    const c=document.createElement('canvas');c.width=c.height=32;
    c.getContext('2d').drawImage(actor(npc.hostile?'raider':'local','south',0,0,false,false),0,0);
    return c;
}

export class PixelArt {
    constructor(){
        this.motion=new WeakMap();
        this.strikes=new WeakMap();
        this.busyUntil=0;
    }
    attack(a,t){
        const now=performance.now();
        this.strikes.set(a,{now,dx:t.x-a.x,dy:t.y-a.y});
        this.busyUntil=now+230;
    }
    drawActor(ctx,e,world,x,y,now){
        let m=this.motion.get(e);
        if(!m||m.world!==world||m.z!==e.z){
            m={world,x:e.x,y:e.y,z:e.z,start:-Infinity,dir:'south',stride:1};
            this.motion.set(e,m);
        }
        if(m.x!==e.x||m.y!==e.y){
            m.dx=e.x-m.x;m.dy=e.y-m.y;m.x=e.x;m.y=e.y;
            m.dir=m.dx?(m.dx>0?'east':'west'):(m.dy>0?'south':'north');
            m.stride*=-1;
            m.start=Math.max(Math.abs(m.dx),Math.abs(m.dy))===1?now:-Infinity;
            this.busyUntil=now+160;
        }
        const p=Math.min(1,(now-m.start)/150);
        const hero=e===world.game.player;
        if (!hero && p<1) {
            x-=Math.round(m.dx*32*(1-p)**2);
            y-=Math.round(m.dy*32*(1-p)**2);
        }
        const role=hero?'runner':e.hostile?'raider':'local';
        const strike=this.strikes.get(e);
        const swing=strike?Math.sin(Math.PI*Math.min(1,(now-strike.now)/210)):0;
        const shake=world.game.combatEffects?.getShakeOffset(e)||{dx:0,dy:0};
        let dir=hero?e.facing:m.dir;
        if(swing>0.01)dir=strike.dx?(strike.dx>0?'east':'west'):strike.dy>0?'south':'north';
        ctx.save();
        ctx.translate(Math.round(x+16+shake.dx+(strike?.dx||0)*swing*9),Math.round(y+shake.dy+(strike?.dy||0)*swing*9));
        if(dir==='west')ctx.scale(-1,1);
        ctx.fillStyle='#050915aa';ctx.beginPath();ctx.ellipse(0,28,13,4,0,0,7);ctx.fill();
        ctx.fillStyle=hero?mint:e.hostile?red:gold;ctx.fillRect(-7,30,14,2);
        const hurt=!!(shake.dx||shake.dy);
        ctx.drawImage(actor(role,dir,p<1?m.stride:0,p<1?0:Math.floor(now/800+e.x)%2,swing>.35,hurt),-16,-2);
        if(swing>.1){
            ctx.translate(0,15);
            ctx.rotate(dir==='north'?-Math.PI/2:dir==='south'?Math.PI/2:0);
            ctx.strokeStyle='#ffefa8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,19,-1,1);ctx.stroke();
        }
        ctx.restore();
    }
    scene(ctx,w,cx,cy,width,height,fov,z,lighting){
        const now=performance.now(), player=w.game.player;
        const visible=(x,y)=>!fov||fov.isVisible(x,y,z);
        const objects=new Map();
        for(const o of w.worldObjects)if(o.z===z)objects.set(o.y*65536+o.x,o);
        const items=new Map();
        for(const i of w.items)if(i.z===z)items.set(i.y*65536+i.x,i);
        // Interpolate the camera with the player, leaving turn resolution immediate.
        let dx=0,dy=0;
        if(this.world===w&&this.z===z){
            if(this.cx!==cx||this.cy!==cy){
                this.slide=Math.abs(this.cx-cx)+Math.abs(this.cy-cy)===1?{x:cx-this.cx,y:cy-this.cy,time:now}:null;
            }
            if(this.slide){
                const f=Math.max(0,1-(now-this.slide.time)/150)**2;
                dx=Math.round(this.slide.x*32*f);dy=Math.round(this.slide.y*32*f);
            }
        }else this.slide=null;
        Object.assign(this,{world:w,z,cx,cy});
        ctx.save();ctx.translate(dx,dy);
        for(let j=-1;j<=height;j++)for(let i=-1;i<=width;i++){
            const x=cx+i,y=cy+j,key=y*65536+x,seen=visible(x,y);
            if(!seen&&!fov.isExplored(x,y,z))continue;
            const t=w.getTile(x,y,z);
            if(!t||t.name==='Void')continue;
            const u=i*32,v=j*32;
            ctx.drawImage(terrain(t,t.isWall?w.getWallBitmask(x,y,z):0,((x*73)^(y*31)^(x*y))&7),u,v);
            if(!t.isWall){
                if(w.getTile(x,y-1,z)?.isWall){
                    ctx.fillStyle='#080e204d';ctx.fillRect(u,v,32,6);
                    ctx.fillStyle='#080e2033';ctx.fillRect(u,v+6,32,3);
                }
                if(w.getTile(x-1,y,z)?.isWall){ctx.fillStyle='#080e203d';ctx.fillRect(u,v,4,32)}
            }
            const obj=objects.get(key);
            if(obj)ctx.drawImage(prop(obj),u,v);
            if(seen&&items.has(key))ctx.drawImage(loot(items.get(key)),u,v);
            const light=seen?(lighting?.getLightLevel(x,y,z)??1):0;
            ctx.fillStyle='#060c1c';ctx.globalAlpha=seen ? .60*(1-Math.min(1,light)):.81;ctx.fillRect(u,v,32,32);
            const tint=seen&&lighting?.getLightTint(x,y,z);
            if(tint){ctx.fillStyle=tint;ctx.globalAlpha=.14*Math.min(1,light);ctx.fillRect(u,v,32,32)}
            ctx.globalAlpha=1;
        }
        for(const e of w.entities){
            if(e.z!==z||!visible(e.x,e.y))continue;

            this.drawActor(ctx,e,w,(e.x-cx)*32-(e===player?dx:0),(e.y-cy)*32-(e===player?dy:0),now);
        }
        w.game.combatEffects?.drawFloatingTexts(ctx,cx,cy,32);
        ctx.restore();
    }
    region(ctx,x,y,biome,color,visible){
        ctx.save();ctx.globalAlpha=visible?1:.4;
        ctx.fillStyle=color;ctx.fillRect(x*32,y*32,31,31);
        ctx.fillStyle='#111a29aa';
        for(let i=0;i<3;i++)ctx.fillRect(x*32+4+i*8,y*32+8+(i%2)*5,6,14-i*2);
        ctx.restore();
    }
}

/* 钩子层：关注引导 / 赞赏 / 排行榜 / 每日上新 */
(function(){
  var miniTool = window.xhs && window.xhs.miniTool;
  function clientVer(){ try{ var lo=window.xhs&&window.xhs.launchOptions; var bv=lo&&lo.miniToolEnv&&lo.miniToolEnv.buildVersion; return Math.floor((Number(bv)||0)/1000); }catch(e){ return 0; } }
  function toast(msg){
    var t=document.createElement('div');t.textContent=msg;
    t.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:rgba(58,38,32,.92);color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:9999;max-width:86vw;text-align:center';
    document.body.appendChild(t);setTimeout(function(){t.remove();},2600);
  }
  function followAuthor(){
    try{
      if(miniTool && typeof miniTool.share==='function' && clientVer()>=9530){ miniTool.share({type:'card'}).catch(function(){toast('点右上角 ··· 也能关注作者');}); return; }
    }catch(e){}
    toast('点右上角 ··· → 作者旁「关注」，下次上新第一时间知道');
  }
  function reward(){
    if(miniTool && typeof miniTool.rewardAuthor==='function' && clientVer()>=9533){
      miniTool.rewardAuthor().then(function(){toast('谢谢你的喜欢 ❤️');}).catch(function(){toast('当前版本暂不支持赞赏');});
    } else toast('在小红书里打开就能赞赏作者啦');
  }
  function totalScore(){
    var coins=0,unlocked=1;
    try{ var d=JSON.parse(localStorage.getItem('xiaodian-decor')||'null'); if(d)coins=d.coins|0; }catch(e){}
    try{ var l=JSON.parse(localStorage.getItem('xiaodian-level')||'null'); if(l)unlocked=l.unlocked|0; }catch(e){}
    return unlocked*1000 + coins;
  }
  function submitScore(){
    if(miniTool && typeof miniTool.submitScore==='function' && clientVer()>=9510){
      miniTool.submitScore({board:1,score:totalScore()}).catch(function(){});
    }
  }
  function showRank(){
    var mask=document.createElement('div');
    mask.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9998;display:flex;align-items:center;justify-content:center';
    mask.innerHTML='<div style="background:#fffdf8;border-radius:20px;padding:20px;width:84vw;max-width:360px;max-height:72vh;overflow:auto">'
      +'<div style="font-size:20px;font-weight:700;margin-bottom:4px">🏆 收纳排行榜</div>'
      +'<div style="color:#8a6f56;font-size:13px;margin-bottom:12px">星星越多排名越高，全三星有隐藏装扮哦</div>'
      +'<div id="rankBody">加载中…</div>'
      +'<button id="rankClose" style="margin-top:16px;width:100%;padding:12px;border-radius:999px;background:#e8804a;color:#fff;font-size:16px">继续收纳</button></div>';
    document.body.appendChild(mask);
    mask.querySelector('#rankClose').onclick=function(){mask.remove();};
    mask.onclick=function(e){if(e.target===mask)mask.remove();};
    var body=mask.querySelector('#rankBody');
    if(!(miniTool && typeof miniTool.getRankList==='function' && clientVer()>=9510)){
      body.innerHTML='你的成绩：<b>'+totalScore()+'</b> 分<br><span style="color:#8a6f56">在小红书里打开就能看到全服排名</span>';return;
    }
    submitScore();
    Promise.all([
      miniTool.getRankList({board:1,period:'all'}).catch(function(){return null;}),
      (typeof miniTool.getMyRank==='function'?miniTool.getMyRank({board:1,period:'all'}).catch(function(){return null;}):Promise.resolve(null))
    ]).then(function(r){
      var list=(r[0]&&r[0].data)||[], mine=r[1];
      var html='';
      if(mine) html+='<div style="background:#fff3e2;border-radius:12px;padding:10px;margin-bottom:10px">我：第 '+(mine.rank||'-')+' 名 · '+(mine.score!=null?mine.score:totalScore())+' 分</div>';
      if(!list.length) html+='<div>还没有人上榜，快来拿第一名🥇</div>';
      list.slice(0,20).forEach(function(it,i){
        html+='<div style="display:flex;justify-content:space-between;padding:7px 4px;border-bottom:1px solid #f0dcc0"><span>'+(i===0?'🥇':i===1?'🥈':i===2?'🥉':(it.rank||i+1)+'.')+' '+(it.nickname||'收纳达人')+'</span><b>'+it.score+'</b></div>';
      });
      body.innerHTML=html;
    });
  }
  /* 浮动按钮 */
  var bar=document.createElement('div');
  bar.style.cssText='position:fixed;right:10px;top:64px;z-index:9997;display:flex;flex-direction:column;gap:8px';
  [['🏆 排行',showRank],['❤️ 赞赏',reward],['＋ 关注',followAuthor]].forEach(function(pair){
    var b=document.createElement('button');b.textContent=pair[0];
    b.style.cssText='padding:8px 12px;border-radius:999px;background:rgba(255,253,248,.95);border:2px solid #f0dcc0;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,.12)';
    b.onclick=pair[1];bar.appendChild(b);
  });
  document.body.appendChild(bar);
  /* 每日上新 + 签到钩子 */
  var TEASERS=['🍦 冰淇淋柜','🧸 玩具角','🌸 花艺架','🍰 甜品柜','🎁 礼品墙','🐠 水产档','📚 书报架'];
  var today=new Date(); var key=today.getFullYear()+'-'+(today.getMonth()+1)+'-'+today.getDate();
  var tomorrow=TEASERS[(today.getDate())%TEASERS.length];
  var claimed=false; try{claimed=localStorage.getItem('shopDaily')===key;}catch(e){}
  if(!claimed){
    var card=document.createElement('div');
    card.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:48px;z-index:9997;background:rgba(255,253,248,.95);border:2px solid #f0dcc0;border-radius:999px;padding:6px 8px 6px 12px;font-size:12px;max-width:78vw;box-shadow:0 2px 10px rgba(0,0,0,.12);display:flex;align-items:center;gap:6px';
    card.innerHTML='<span>明日上新 <b>'+tomorrow+'</b></span>'
      +'<button id="dailyBtn" style="padding:4px 10px;border-radius:999px;background:#e8804a;color:#fff;border:none;white-space:nowrap">'+(claimed?'已签到 ✓':'签到 +20🪙')+'</button>'
      +'<button id="dailyClose" style="padding:2px 6px;border-radius:999px;background:transparent;color:#8a6f56;border:none">✕</button>';
    document.body.appendChild(card);
    card.querySelector('#dailyClose').onclick=function(){card.remove();};
    setTimeout(function(){ if(card.parentNode && !claimed) card.style.opacity='.85'; },4000);
    card.querySelector('#dailyBtn').onclick=function(){
      if(claimed){followAuthor();return;}
      claimed=true; try{localStorage.setItem('shopDaily',key);}catch(e){}
      try{ var d=JSON.parse(localStorage.getItem('xiaodian-decor')||'null')||{coins:50,owned:{},equipped:{}}; d.coins=(d.coins|0)+20; localStorage.setItem('xiaodian-decor',JSON.stringify(d)); var cc=document.getElementById('coinCount'); if(cc)cc.textContent=d.coins; }catch(e){}
      this.textContent='已签到 ✓'; setTimeout(function(){card.style.display='none';},1200); toast('签到成功 +20🪙 明天还有新货架，记得回来');
    };
  }
  /* 过关后：上榜 + 关注/赞赏引导 */
  var resultEl=document.getElementById('result');
  if(resultEl && window.MutationObserver){
    new MutationObserver(function(){
      if(resultEl.hidden) return;
      submitScore();
      if(resultEl.querySelector('#hookRow'))return;
      var row=document.createElement('div');row.id='hookRow';
      row.style.cssText='margin-top:14px;display:flex;flex-direction:column;gap:8px';
      row.innerHTML='<div style="font-size:14px;color:#8a6f56">明日上新 '+tomorrow+'，关注作者第一时间玩到✨</div>'
        +'<button id="hookFollow" style="padding:12px;border-radius:999px;background:#ff2442;color:#fff;font-size:16px;font-weight:700;border:none">＋ 关注作者，下次上新不错过</button>'
        +'<div style="display:flex;gap:8px"><button id="hookRank" style="flex:1;padding:10px;border-radius:999px;background:#fff3e2;font-size:15px;border:none">🏆 看排名</button>'
        +'<button id="hookReward" style="flex:1;padding:10px;border-radius:999px;background:#fff3e2;font-size:15px;border:none">❤️ 请作者喝奶茶</button></div>';
      resultEl.appendChild(row);
      row.querySelector('#hookFollow').onclick=followAuthor;
      row.querySelector('#hookRank').onclick=showRank;
      row.querySelector('#hookReward').onclick=reward;
    }).observe(resultEl,{attributes:true,attributeFilter:['hidden']});
  }
})();

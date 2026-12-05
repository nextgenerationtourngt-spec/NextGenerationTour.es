const query=new URLSearchParams(location.search);
if(query.get('renderer')==='unity') {
  import('./unity-bridge.js').catch(error=>{
    console.error('Unity bridge:',error);
    import('./experience.js');
  });
} else import('./experience.js');

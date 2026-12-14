export function Plate({school}){
 const n=Array.from(school.name).reduce((a,c)=>a+c.codePointAt(0),0);
 return <div className="plate" style={{background:['#364f62','#604f46','#334e49','#464b62','#42454b'][n%5]}}>
  <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <circle cx={245+n%110} cy={40+n%48} r="34" fill="#ede6d4"/>
   {Array.from({length:11},(_,i)=>{
    const x=65+i*33,y=48+Math.sin(i*.63+n)*34+i*3;
    return <g key={i}><path d={`M${x} ${y}l14 -7 19 8V160h-33Z`} fill="#101923"/>
     <path d={`M${x} ${y}l14 -7V160h-14Z`} fill={i%3?'#b4c0c8':'#e5e2d9'}/>
     <path d={`M${x+19} ${y}V160m5 0V${y+2}m5 2V160`} stroke="#505d68"/></g>
   })}
  </svg>
  <span>{school.country.toUpperCase()} / {school.college?'COLLEGE':'UNIVERSITY'}</span>
 </div>
}

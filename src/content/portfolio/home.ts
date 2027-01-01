/** One canonical reading order for the full menu and the hero index. */
export const homeContents = [
  {id:'about',title:'About',path:'/about'},
  {id:'experience',title:'Experience',path:'/experience'},
  {id:'work',title:'Projects',path:'/projects'},
  {id:'impact',title:'Impact',path:'/impact'},
  {id:'stack',title:'Skills',path:'/stack'},
  {id:'writing',title:'Writing',path:'/#writing'},
  {id:'recommendations',title:'Recommendations',path:'/recommendations'},
  {id:'contact',title:'Contact',path:'/contact'},
];
export const primaryHomeContents = homeContents.filter(({id})=>['about','work','contact'].includes(id));
export const heroHomeContents = homeContents.filter(({id})=>['about','experience','work','writing'].includes(id));

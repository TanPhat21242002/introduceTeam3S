// Coordinates are measured on the 465 × 440 source plan (left, top).
export const floorThreePlanSize = { width:465, height:440 };

const workTables = [
  { x:60, width:63, chairs:[47,75] },
  { x:148, width:83, chairs:[122,149,176] },
  { x:239, width:63, chairs:[226,254] },
];
const workRows = [
  { y:202, chairRows:[179,225] },
  { y:271, chairRows:[247,294] },
];
const paired = (columns, rows) => rows.flatMap(y=>columns.map(x=>[x,y]));
const stations = workRows.flatMap(({y,chairRows})=>
  workTables.map(({x,width,chairs})=>({x,y,width,depth:28,work:true,chairs:paired(chairs,chairRows)}))
);
stations.push(
  {x:183,y:356,width:63,depth:28,work:true,chairs:paired([170,197],[331,378])},
  {x:260,y:356,width:63,depth:28,work:true,chairs:paired([246,274],[331,378])},
  {x:121,y:363,width:28,depth:14,chairs:[[121,377]]},
  {x:324,y:310,width:58,depth:40,shape:'round',chairs:[[323,285],[300,330],[345,330]]},
  {x:399,y:228,width:26,depth:92,chairs:[
    [398,175], ...paired([378,418],[194,216,239,261]), [398,281],
  ]},
  {x:325,y:208,width:26,depth:80,chairs:paired([305,345],[188,208,229])},
  {x:51,y:371,width:49,depth:23,chairs:[[57,392]]},
);

let number = 1;
export const floorThreeTables = stations.map(({chairs,...table})=>({
  ...table,
  seats:chairs.map(([x,y])=>({number:String(number++),x,y})),
}));
export const floorThreeSeats = floorThreeTables.flatMap(table=>table.seats);

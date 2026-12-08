export const officeWidth = 23;
export const floorSixDepth = 30;

const columns = [
  { code: 'A', x: 13, width: 4.75, seatsPerSide: 4, firstSeat: 1 },
  { code: 'B', x: 37, width: 4.80, seatsPerSide: 4, firstSeat: 9 },
  { code: 'C', x: 68, width: 7.00, seatsPerSide: 6, firstSeat: 17 },
];

// Keep seats 1–112. Continue numbering the added work seats, then the end desks and lounge.
const rowPositions = [22,30,38,46,54,62,70];
let nextSeat = 113;
const workTables = rowPositions.flatMap((y,row)=>
  columns.map(({code,x,width,seatsPerSide,firstSeat},column)=>{
    const provisional = row>=4;
    const first = row*28+firstSeat;
    const id = provisional ? `${code}${row+1}` : String(first);
    const keptPerSide = id === 'C6' ? 3 : seatsPerSide;
    const widthFraction = keptPerSide/seatsPerSide;
    const keptWidth = width*widthFraction;
    const keptCenter = x-(width-keptWidth)/2/officeWidth*100;
    const seats = [0,seatsPerSide].map(offset=>
      Array.from({length:keptPerSide},(_,position)=>{
        const index = offset+position;
        return String(provisional ? nextSeat++ : first+index);
      })
    );
    return {id,x:keptCenter,y,width:keptWidth,widthFraction,seats,row,column};
  })
);

const endDesks = [
  {id:'D1',x:5,y:13,column:0,chairSide:-1},
  {id:'D2',x:78,y:13,column:2,chairSide:1},
].map(desk=>({...desk,solo:true,seats:[[String(nextSeat++)]]}));

export const roundTableChairRadius = .94;
export const floorSixRoundTables = [13,28].map(x=>({
  x,y:93,round:true,seats:[Array.from({length:6},()=>String(nextSeat++))],
}));
export const floorSixTables = [...workTables,...endDesks,...floorSixRoundTables];

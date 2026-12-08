const columns = [
  { code: 'A', x: 13, width: 4.75, seatsPerSide: 4, firstSeat: 1 },
  { code: 'B', x: 37, width: 4.80, seatsPerSide: 4, firstSeat: 9 },
  { code: 'C', x: 68, width: 7.00, seatsPerSide: 6, firstSeat: 17 },
];

// Keep the existing numbered seats. Extra tables use provisional row codes.
const rowPositions = [22,30,38,46,54,62,70];
const workTables = rowPositions.flatMap((y,row)=>
  columns.map(({code,x,width,seatsPerSide,firstSeat},column)=>{
    const provisional = row>=4;
    const first = row*28+firstSeat;
    const id = provisional ? `${code}${row+1}` : String(first);
    const seats = [0,seatsPerSide].map(offset=>
      Array.from({length:seatsPerSide},(_,position)=>{
        const index = offset+position;
        return provisional ? `${id}-${index+1}` : String(first+index);
      })
    );
    return {id,x,y,width,seats,row,column,provisional};
  })
);

const endDesks = [
  {id:'D1',x:5,y:13,column:0,chairSide:-1},
  {id:'D2',x:78,y:13,column:2,chairSide:1},
].map(desk=>({...desk,solo:true,provisional:true,seats:[[desk.id]]}));

export const floorSixTables = [...endDesks,...workTables];
export const tableLabel = ({id,provisional,seats:[near,far]}) => provisional ? id : `${near[0]}–${far.at(-1)}`;

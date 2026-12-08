const columns = [
  { code: 'A', x: 13, width: 4.75, seatsPerSide: 4, firstSeat: 1, tables: 7 },
  { code: 'B', x: 37, width: 4.80, seatsPerSide: 4, firstSeat: 9, tables: 7 },
  { code: 'C', x: 68, width: 7.00, seatsPerSide: 6, firstSeat: 17, tables: 4 },
];

// Keep the existing numbered seats. Extra tables use provisional row codes.
const rowPositions = [20,30,40,50,60,70,80];
export const floorSixTables = rowPositions.flatMap((y,row)=>
  columns.flatMap(({code,x,width,seatsPerSide,firstSeat,tables},column)=>{
    if (row>=tables) return [];
    const provisional = row>=4;
    const first = row*28+firstSeat;
    const id = provisional ? `${code}${row+1}` : String(first);
    const seats = [0,seatsPerSide].map(offset=>
      Array.from({length:seatsPerSide},(_,position)=>{
        const index = offset+position;
        return provisional ? `${id}-${index+1}` : String(first+index);
      })
    );
    return [{id,x,y,width,seats,row,column,provisional}];
  })
);

export const tableLabel = ({id,provisional,seats:[near,far]}) => provisional ? id : `${near[0]}–${far.at(-1)}`;

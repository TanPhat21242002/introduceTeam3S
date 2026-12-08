const columns = [
  { x: 13, width: 4.75, seatsPerSide: 4, firstSeat: 1 },
  { x: 37, width: 4.80, seatsPerSide: 4, firstSeat: 9 },
  { x: 68, width: 7.00, seatsPerSide: 6, firstSeat: 17 },
];

// Seat numbers increase across both sides of each table, then move to the next table.
export const floorSixTables = [24,39,54,69].flatMap((y,row)=>
  columns.map(({x,width,seatsPerSide,firstSeat})=>{
    const first = row*28+firstSeat;
    const seats = [0,seatsPerSide].map(offset=>
      Array.from({length:seatsPerSide},(_,position)=>String(first+offset+position))
    );
    return {id:first,x,y,width,seats};
  })
);

export const tableNumbers = ({seats:[near,far]}) => `${near[0]}–${far.at(-1)}`;

// Mỗi số ghế thuộc một tầng. Dùng cặp tầng và số ghế để gán hồ sơ.
// Mỗi hồ sơ trỏ đến ảnh riêng trong assets và có thể thay bằng dữ liệu thật.
export const team = [
  { floor: '6', seat: '1', demo: true },
  { floor: '6', seat: '5', name: 'Quang Huy', age: 28, slogan: 'Chuyến đi nào cũng có chuyện hay.', hobbies: ['Trekking', 'Bóng đá'], photo: 'member-2.jpg' },
  { floor: '6', seat: '75', name: 'Thảo Linh', age: 25, slogan: 'Cứ thử một điều mới mỗi ngày.', hobbies: ['Đọc sách', 'Làm bánh'], photo: 'member-3.jpg' },
  { floor: '3', seat: '1', name: 'Gia Bảo', age: 27, slogan: 'Có đồng đội là có đường đi.', hobbies: ['Cầu lông', 'Khám phá ẩm thực'], photo: 'member-4.jpg' },
  { floor: '3', seat: '26', name: 'Ngọc Mai', age: 24, slogan: 'Thu gom khoảnh khắc đẹp.', hobbies: ['Vẽ', 'Du lịch'], photo: 'member-5.jpg' },
  { floor: '3', seat: '34', name: 'Đức Phúc', age: 29, slogan: 'Kế hoạch tuyệt nhất là đi cùng hội bạn.', hobbies: ['Đạp xe', 'Board game'], photo: 'member-6.jpg' },
];

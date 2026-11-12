// Quy ước đặt key trên S3: mỗi conversion là 1 "thư mục" pdf/<id>/
//   pdf/<id>/original.pdf        ← file PDF người dùng upload
//   pdf/<id>/pages/page-1.jpg    ← ảnh từng trang
// Xoá cả conversion = xoá mọi key bắt đầu bằng conversionFolder(id)
export const conversionFolder = (id: string) => `pdf/${id}/`;
export const originalKey = (id: string) => `pdf/${id}/original.pdf`;
export const pageKey = (id: string, pageNumber: number) =>
  `pdf/${id}/pages/page-${pageNumber}.jpg`;

// Số trang trên thanh địa chỉ do người dùng sửa được nên giá trị lạ thì về trang 1.
export function readPage(searchParams) {
  const page = Number(searchParams.get('page'));
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

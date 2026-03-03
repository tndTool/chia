/** Thành viên nhóm */
export interface Member {
  id: string;
  name: string;
}

/** Khoản chi tiêu */
export interface Expense {
  id: string;
  name: string;
  amount: number;
  payerId: string;
  splitAmongIds: string[]; // IDs thành viên được chia tiền
}

/** Kết quả thanh toán: A cần trả cho B */
export interface Settlement {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
}

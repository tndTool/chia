import { Injectable } from '@angular/core';
import { Member, Expense, Settlement } from '../models/expense.model';

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  /**
   * Tính toán kết quả chia tiền (ai trả cho ai).
   * groupFund: quỹ chung — trừ vào tổng kết quả (giảm số tiền cần chuyển).
   */
  calculateSettlements(
    members: Member[],
    expenses: Expense[],
    groupFund = 0
  ): Settlement[] {
    const balances = new Map<string, number>();
    members.forEach((m) => balances.set(m.id, 0));

    expenses.forEach((exp) => {
      const payerId = exp.payerId;
      const splitCount = exp.splitAmongIds.length;
      if (splitCount === 0) return;

      const share = exp.amount / splitCount;
      balances.set(payerId, (balances.get(payerId) ?? 0) + exp.amount);

      exp.splitAmongIds.forEach((id) => {
        balances.set(id, (balances.get(id) ?? 0) - share);
      });
    });

    const debitors: { id: string; amount: number }[] = [];
    const creditors: { id: string; amount: number }[] = [];

    balances.forEach((amt, id) => {
      if (amt < -0.01) debitors.push({ id, amount: -amt });
      else if (amt > 0.01) creditors.push({ id, amount: amt });
    });

    const settlements: Settlement[] = [];
    let di = 0;
    let ci = 0;

    while (di < debitors.length && ci < creditors.length) {
      const debt = debitors[di];
      const credit = creditors[ci];
      const pay = Math.min(debt.amount, credit.amount);

      if (pay > 0.01) {
        const from = members.find((m) => m.id === debt.id);
        const to = members.find((m) => m.id === credit.id);
        if (from && to) {
          settlements.push({
            fromId: from.id,
            fromName: from.name,
            toId: to.id,
            toName: to.name,
            amount: Math.round(pay),
          });
        }
        debt.amount -= pay;
        credit.amount -= pay;
      }
      if (debt.amount < 0.01) di++;
      if (credit.amount < 0.01) ci++;
    }

    if (groupFund > 0 && settlements.length > 0) {
      const totalToPay = settlements.reduce((s, x) => s + x.amount, 0);
      if (totalToPay > 0 && groupFund < totalToPay) {
        const scale = (totalToPay - groupFund) / totalToPay;
        return settlements.map((s) => ({
          ...s,
          amount: Math.round(s.amount * scale),
        })).filter((s) => s.amount > 0);
      }
      if (groupFund >= totalToPay) {
        return [];
      }
    }

    return settlements;
  }

  /** Định dạng số tiền VND */
  formatAmount(amount: number): string {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  }
}

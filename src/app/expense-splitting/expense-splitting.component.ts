import { Component, ViewChild, ElementRef } from '@angular/core';
import { Member, Expense } from '../models/expense.model';
import { ExpenseService } from '../services/expense.service';
import { ThemeService } from '../services/theme.service';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-expense-splitting',
  templateUrl: './expense-splitting.component.html',
  styleUrls: ['./expense-splitting.component.scss'],
})
export class ExpenseSplittingComponent {
  /** Giới hạn ký tự cho validation */
  readonly MAX_TITLE = 100;
  readonly MAX_MEMBER_NAME = 50;
  readonly MAX_EXPENSE_NAME = 100;
  readonly MAX_AMOUNT_LENGTH = 15;

  /** Tiêu đề nhóm chi phí (vd: Chuyến du lịch Đà Lạt) */
  groupTitle = '';

  members: Member[] = [];
  expenses: Expense[] = [];

  /** Form thêm chi tiêu */
  newExpenseName = '';
  newExpenseAmount = '';
  newExpensePayerId = '';
  newExpenseSplitAmongIds: string[] = [];

  /** Form thêm thành viên */
  newMemberName = '';

  /** Đang sửa thành viên */
  editingMemberId: string | null = null;
  editMemberName = '';
  /** Đã thử submit form sửa thành viên */
  memberEditFormAttempted = false;

  /** Quỹ chung nhóm (chuỗi hiển thị có dấu chấm) */
  groupFundInput = '';

  /** Đã thử submit form thêm chi tiêu (để hiển thị validation) */
  expenseFormAttempted = false;

  /** Đã thử submit form sửa chi tiêu (để hiển thị validation) */
  editFormAttempted = false;

  /** Đang sửa chi tiêu */
  editingExpenseId: string | null = null;
  editExpenseName = '';
  editExpenseAmount = '';
  editExpensePayerId = '';
  editExpenseSplitAmongIds: string[] = [];

  @ViewChild('exportArea') exportAreaRef!: ElementRef<HTMLElement>;

  private memberIdCounter = 0;
  private expenseIdCounter = 0;

  constructor(
    public expenseService: ExpenseService,
    public themeService: ThemeService
  ) {}

  addMember(): void {
    const name = this.newMemberName?.trim();
    if (!name) return;
    this.members.push({
      id: `m${++this.memberIdCounter}`,
      name,
    });
    this.newMemberName = '';
    if (this.members.length === 1) {
      this.newExpensePayerId = this.members[0].id;
    }
  }

  /** Kiểm tra thành viên có trong chi tiêu không (người trả hoặc được chia) */
  canRemoveMember(memberId: string): boolean {
    return !this.expenses.some(
      (exp) =>
        exp.payerId === memberId || exp.splitAmongIds.includes(memberId)
    );
  }

  removeMember(id: string): void {
    if (!this.canRemoveMember(id)) return;
    this.members = this.members.filter((m) => m.id !== id);
    this.expenses = this.expenses.map((exp) => ({
      ...exp,
      splitAmongIds: exp.splitAmongIds.filter((sid) => sid !== id),
    }));
    if (this.newExpensePayerId === id) {
      this.newExpensePayerId = this.members[0]?.id ?? '';
    }
    if (this.editingMemberId === id) {
      this.cancelEditMember();
    }
  }

  startEditMember(member: Member): void {
    this.editingMemberId = member.id;
    this.editMemberName = member.name;
  }

  cancelEditMember(): void {
    this.editingMemberId = null;
    this.memberEditFormAttempted = false;
  }

  saveEditMember(): void {
    if (!this.editingMemberId) return;
    this.memberEditFormAttempted = true;
    const name = this.editMemberName?.trim();
    if (!name) return;
    const idx = this.members.findIndex((m) => m.id === this.editingMemberId);
    if (idx >= 0) {
      this.members[idx] = { ...this.members[idx], name };
    }
    this.memberEditFormAttempted = false;
    this.cancelEditMember();
  }

  toggleSplitMember(memberId: string): void {
    const idx = this.newExpenseSplitAmongIds.indexOf(memberId);
    if (idx >= 0) {
      this.newExpenseSplitAmongIds.splice(idx, 1);
    } else {
      this.newExpenseSplitAmongIds.push(memberId);
    }
  }

  isSplitSelected(memberId: string): boolean {
    return this.newExpenseSplitAmongIds.includes(memberId);
  }

  selectAllSplitMembers(): void {
    this.newExpenseSplitAmongIds = this.members.map((m) => m.id);
  }

  selectAllEditSplitMembers(): void {
    this.editExpenseSplitAmongIds = this.members.map((m) => m.id);
  }

  /** Chỉ cho phép nhập số (0-9) và phím điều khiển */
  allowOnlyDigits(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) return;
    const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (allowed.includes(event.key)) return;
    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  /** Định dạng số tiền nhập với dấu chấm nghìn (vd: 100.000) */
  formatAmountInput(value: string): void {
    const digits = (value ?? '').replace(/\D/g, '');
    this.newExpenseAmount =
      digits === '' ? '' : digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  /** Định dạng ô nhập quỹ chung */
  formatFundInput(value: string): void {
    const digits = (value ?? '').replace(/\D/g, '');
    this.groupFundInput =
      digits === '' ? '' : digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  get totalFund(): number {
    const raw = this.groupFundInput.replace(/\D/g, '') || '0';
    return parseInt(raw, 10);
  }

  get canAddExpense(): boolean {
    const name = this.newExpenseName?.trim();
    const amount = parseInt(
      this.newExpenseAmount?.replace(/\D/g, '') ?? '0',
      10
    );
    return (
      !!name &&
      amount > 0 &&
      !!this.newExpensePayerId &&
      this.newExpenseSplitAmongIds.length > 0
    );
  }

  addExpense(): void {
    this.expenseFormAttempted = true;
    const name = this.newExpenseName?.trim();
    const amount = parseInt(this.newExpenseAmount?.replace(/\D/g, '') ?? '0', 10);
    if (!name || amount <= 0 || !this.newExpensePayerId) return;
    if (this.newExpenseSplitAmongIds.length === 0) return;

    this.expenseFormAttempted = false;
    this.expenses.push({
      id: `e${++this.expenseIdCounter}`,
      name,
      amount,
      payerId: this.newExpensePayerId,
      splitAmongIds: [...this.newExpenseSplitAmongIds],
    });
    this.newExpenseName = '';
    this.newExpenseAmount = '';
  }

  removeExpense(id: string): void {
    this.expenses = this.expenses.filter((e) => e.id !== id);
    if (this.editingExpenseId === id) {
      this.cancelEdit();
    }
  }

  startEdit(expense: Expense): void {
    this.editingExpenseId = expense.id;
    this.editExpenseName = expense.name;
    this.editExpenseAmount =
      expense.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    this.editExpensePayerId = expense.payerId;
    this.editExpenseSplitAmongIds = [...expense.splitAmongIds];
  }

  cancelEdit(): void {
    this.editingExpenseId = null;
    this.editFormAttempted = false;
  }

  toggleEditSplitMember(memberId: string): void {
    const idx = this.editExpenseSplitAmongIds.indexOf(memberId);
    if (idx >= 0) {
      this.editExpenseSplitAmongIds.splice(idx, 1);
    } else {
      this.editExpenseSplitAmongIds.push(memberId);
    }
  }

  isEditSplitSelected(memberId: string): boolean {
    return this.editExpenseSplitAmongIds.includes(memberId);
  }

  formatEditAmountInput(value: string): void {
    const digits = (value ?? '').replace(/\D/g, '');
    this.editExpenseAmount =
      digits === '' ? '' : digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  get canSaveEdit(): boolean {
    const name = this.editExpenseName?.trim();
    const amount = parseInt(
      this.editExpenseAmount?.replace(/\D/g, '') ?? '0',
      10
    );
    return (
      !!name &&
      amount > 0 &&
      !!this.editExpensePayerId &&
      this.editExpenseSplitAmongIds.length > 0
    );
  }

  saveEdit(): void {
    if (!this.editingExpenseId) return;
    this.editFormAttempted = true;
    const name = this.editExpenseName?.trim();
    const amount = parseInt(
      this.editExpenseAmount?.replace(/\D/g, '') ?? '0',
      10
    );
    if (!name || amount <= 0 || !this.editExpensePayerId) return;
    if (this.editExpenseSplitAmongIds.length === 0) return;

    this.editFormAttempted = false;
    const idx = this.expenses.findIndex((e) => e.id === this.editingExpenseId);
    if (idx >= 0) {
      this.expenses[idx] = {
        ...this.expenses[idx],
        name,
        amount,
        payerId: this.editExpensePayerId,
        splitAmongIds: [...this.editExpenseSplitAmongIds],
      };
    }
    this.cancelEdit();
  }

  getPayerName(payerId: string): string {
    return this.members.find((m) => m.id === payerId)?.name ?? '';
  }

  getSplitAmongNames(expense: Expense): string[] {
    return expense.splitAmongIds
      .map((id) => this.members.find((m) => m.id === id)?.name)
      .filter((n): n is string => !!n);
  }

  /** Parse số tiền từ chuỗi có dấu chấm (dùng cho validation) */
  getParsedAmount(value: string): number {
    const raw = (value ?? '').replace(/\D/g, '') || '0';
    return parseInt(raw, 10);
  }

  get totalAmount(): number {
    return this.expenses.reduce((sum, e) => sum + e.amount, 0);
  }

  get settlements() {
    return this.expenseService.calculateSettlements(
      this.members,
      this.expenses,
      this.totalFund
    );
  }

  copyResults(): void {
    const lines = this.settlements.map(
      (s) => `${s.fromName} → ${s.toName}: ${this.expenseService.formatAmount(s.amount)}`
    );
    const text = this.groupTitle
      ? `${this.groupTitle}\n\n${lines.join('\n')}`
      : lines.join('\n');
    navigator.clipboard.writeText(text);
  }

  async exportImage(): Promise<void> {
    const el = this.exportAreaRef?.nativeElement;
    if (!el) return;
    try {
      const bg = this.themeService.isDark ? '#111827' : '#f8fafc';
      const canvas = await html2canvas(el, {
        backgroundColor: bg,
        scale: 2,
        useCORS: true,
      });
      const link = document.createElement('a');
      const fileName = this.groupTitle
        ? `ket-qua-chia-tien-${this.groupTitle.replace(/\s+/g, '-')}.png`
        : 'ket-qua-chia-tien.png';
      link.download = fileName;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      console.error('Xuất ảnh thất bại');
    }
  }
}

export interface TransactionItem {
  id: number;
  description: string;
  amount: number;
}

export interface Transaction {
  id: string;
  restaurant: string;
  date: string;
  tax: number;
  tip: number;
  venmoHandle?: string;
  items: TransactionItem[];
  participants: Person[];
}

export interface Person {
  id: number;
  name: string;
  items: number[];
  venmoHandle?: string;
}

export interface SelectedItems {
  [key: number]: number[];
}

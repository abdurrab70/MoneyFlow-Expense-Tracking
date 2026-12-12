import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "./Modal.jsx";
import CategoryInput from "./CategoryInput.jsx";
import {
  useAddTransactionMutation,
  useUpdateTransactionMutation,
} from "../services/api.js";

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

export default function TransactionForm({ onClose, transaction = null }) {
  const editing = Boolean(transaction);
  const [add, { isLoading: adding }] = useAddTransactionMutation();
  const [update, { isLoading: updating }] = useUpdateTransactionMutation();
  const incomeCategories = ["Salary", "Eid Bonus", "Yearly Bonus"];
  const expenseCategories = [
    "House Rent",
    "Electricity",
    "Gas",
    "Water and Trash",
    "Oil",
    "Sugar",
    "Milk",
    "Groceries",
    "Food",
    "Transport",
    "Internet",
    "Healthcare",
    "Education",
    "Shopping",
  ];
  const [form, setForm] = useState({
    type: transaction?.type || "expense",
    amount: transaction?.amount ?? "",
    category: transaction?.category || "Food",
    description: transaction?.description || "",
    date: transaction?.date
      ? new Date(transaction.date).toISOString().slice(0, 10)
      : today(),
    paymentMethod: transaction?.paymentMethod || "Cash",
  });
  const isLoading = adding || updating;
  const change = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

  async function submit(event) {
    event.preventDefault();
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editing) await update({ id: transaction._id, ...payload }).unwrap();
      else await add(payload).unwrap();
      toast.success(editing ? "Transaction updated" : "Transaction added");
      onClose();
    } catch (error) {
      toast.error(error.data?.message || "Could not save transaction");
    }
  }

  return (
    <Modal
      title={editing ? `Edit ${transaction.type}` : "Add transaction"}
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={submit}>
        <div className="segmented">
          <button
            type="button"
            disabled={editing}
            className={form.type === "expense" ? "active" : ""}
            onClick={() =>
              setForm({
                ...form,
                type: "expense",
                category: expenseCategories.includes(form.category)
                  ? form.category
                  : "Food",
              })
            }
          >
            Expense
          </button>
          <button
            type="button"
            disabled={editing}
            className={form.type === "income" ? "active" : ""}
            onClick={() =>
              setForm({
                ...form,
                type: "income",
                category: incomeCategories.includes(form.category)
                  ? form.category
                  : "Salary",
              })
            }
          >
            Income
          </button>
        </div>
        {editing && (
          <p className="muted tiny">
            Transaction type cannot be changed after creation.
          </p>
        )}

        <label>
          Category
          <CategoryInput
            value={form.category}
            onChange={(category) =>
              setForm((current) => ({ ...current, category }))
            }
            options={
              form.type === "income" ? incomeCategories : expenseCategories
            }
          />
        </label>
        <label>
          Amount
          <input
            required
            min="0.01"
            max="999999999999"
            step="0.01"
            type="number"
            name="amount"
            value={form.amount}
            onChange={change}
            placeholder="0.00"
          />
        </label>
        {editing && (
          <label>
            Date
            <input
              required
              type="date"
              name="date"
              value={form.date}
              onChange={change}
            />
          </label>
        )}
        <label>
          Payment method
          <select
            name="paymentMethod"
            value={form.paymentMethod}
            onChange={change}
          >
            <option>Cash</option>
            <option>Bank</option>
            <option>Card</option>
            <option>Mobile Banking</option>
            <option>Other</option>
          </select>
        </label>
        <label>
          Description
          <input
            maxLength="240"
            name="description"
            value={form.description}
            onChange={change}
            placeholder="What was this for?"
          />
        </label>
        <button className="primary-button" disabled={isLoading}>
          {isLoading
            ? "Saving…"
            : editing
              ? "Save changes"
              : "Save transaction"}
        </button>
      </form>
    </Modal>
  );
}

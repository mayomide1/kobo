import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

import "../css/Transactions.css";

import { IoMdAdd, IoMdSearch } from "react-icons/io";
import { FaEdit } from "react-icons/fa";
import { MdDelete } from "react-icons/md";

const api = import.meta.env.VITE_API_URL;

const CATEGORIES = {
  expense: [
    { value: "food", label: "Food" },
    { value: "transport", label: "Transport" },
    { value: "bills", label: "Bills" },
    { value: "others", label: "Others" },
  ],
  income: [
    { value: "salary", label: "Salary" },
    { value: "freelance", label: "Freelance" },
    { value: "investment", label: "Investment" },
    { value: "others", label: "Others" },
  ],
};

function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [transactionType, setTransactionType] = useState("all");

  const [editingId, setEditingId] = useState("");
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES.expense[0].value);
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  async function handleGetTransactions() {
    try {
      const token = localStorage.getItem("token");

      setLoading(true);
      setError("");

      const response = await axios.get(`${api}/transactions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTransactions(response.data);
    } catch (error) {
      const backendMessage = error.response?.data?.message || error.message;
      setError(backendMessage);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteTransaction(id) {
    setError("");
    if (!window.confirm("Permanently delete this transaction")) return;
    try {
      await axios.delete(`${api}/delete-transaction/${id}`);
      handleGetTransactions();
    } catch (error) {
      const backendMessage = error.response?.data?.message || error.message;
      setError(backendMessage);
    }
  }

  function openEdit(t) {
    setEditError("");
    setEditingId(t._id);
    setType(t.type);
    setAmount(t.amount);
    setDescription(t.description || "");
    setCategory(t.category);
    setDate(t.date ? t.date.slice(0, 10) : today());
  }

  function closeEdit() {
    setEditingId("");
    setEditError("");
  }

  function handleTypeChange(newType) {
    setType(newType);
    setCategory(CATEGORIES[newType][0].value);
  }

  function handleTransactionType(e) {
    const type = e.target.value;
    setTransactionType(type);
    console.log(type);
  }

  async function handleUpdateTransaction(e) {
    e.preventDefault();
    setEditError("");
    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      await axios.put(
        `${api}/edit-transaction/${editingId}`, // adjust to your real route
        { type, amount: Number(amount), description, category, date },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      closeEdit();
      handleGetTransactions();
    } catch (err) {
      setEditError(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    handleGetTransactions();
    console.log(transactionType);
  }, []);

  // Close the edit modal with the Escape key
  useEffect(() => {
    if (!editingId) return;
    function onKeyDown(e) {
      if (e.key === "Escape") closeEdit();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingId]);

  function formatDate(dateString) {
    if (!dateString) return "-";

    return new Date(dateString).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const query = search.trim().toLowerCase();
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = `${t.description || ""}`
      .toLowerCase()
      .includes(query);
    const matchesType = transactionType === "all" || t.type === transactionType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="transaction">
      <main className="transaction-main">
        <header className="transaction-header">
          <h2>Transactions</h2>

          <Link to="/add-transaction" className="transaction-add">
            <IoMdAdd /> Add transaction
          </Link>
        </header>

        {/* Search on the left, filters on the right */}
        <div className="transaction-toolbar">
          <div className="transaction-search">
            <input
              type="search"
              placeholder="Search description"
              aria-label="Search transactions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <IoMdSearch
              className="transaction-search-icon"
              aria-hidden="true"
            />
          </div>

          <div className="transaction-filters">
            <div className="transaction-filter">
              <label htmlFor="transaction-type" className="visually-hidden">
                Filter by type
              </label>
              <select
                id="transaction-type"
                className="transaction-select"
                value={transactionType}
                onChange={handleTransactionType}
              >
                <option value="all">All</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            {/* Add your next filters here, each inside its own
                <div className="transaction-filter"> ... </div> */}
          </div>
        </div>

        <section className="transaction-content">
          <div className="transaction-table-wrapper">
            {loading && (
              <div className="transaction-state" role="status">
                <span className="transaction-spinner" aria-hidden="true"></span>
                <p>Loading...</p>
              </div>
            )}

            {error && (
              <div className="transaction-state">
                <p className="transaction-error" role="alert">
                  {error}
                </p>
              </div>
            )}

            {!loading && !error && transactions.length === 0 && (
              <div className="transaction-state transaction-empty">
                <h3>No transactions yet</h3>
                <p>
                  Start tracking your income and expenses by adding your first
                  transaction.
                </p>
                <Link to="/add-transaction">
                  <button className="transaction-btn transaction-btn-primary">
                    Add Transaction
                  </button>
                </Link>
              </div>
            )}

            {!loading &&
              !error &&
              transactions.length > 0 &&
              filteredTransactions.length === 0 && (
                <div className="transaction-state">
                  <p>No transactions match “{search}”.</p>
                </div>
              )}

            {!loading && !error && filteredTransactions.length > 0 && (
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((transaction) => (
                    <tr key={transaction._id}>
                      <td className="transaction-date" data-label="Date">
                        <span>{formatDate(transaction.date)}</span>
                      </td>
                      <td
                        className={`transaction-description ${
                          transaction.description
                            ? ""
                            : "transaction-description-empty"
                        }`}
                        data-label="Description"
                      >
                        <span>{transaction.description}</span>
                      </td>
                      <td
                        className="transaction-category"
                        data-label="Category"
                      >
                        <span>{transaction.category}</span>
                      </td>
                      <td
                        className={`transaction-amount transaction-amount-${transaction.type}`}
                      >
                        ₦{transaction.amount.toLocaleString()}
                      </td>
                      <td className="transaction-actions-cell">
                        <div className="transaction-actions">
                          <button
                            className="transaction-btn transaction-btn-edit"
                            aria-label="Edit transaction"
                            onClick={() => openEdit(transaction)}
                          >
                            <FaEdit />
                            <span className="transaction-btn-text">Edit</span>
                          </button>
                          <button
                            className="transaction-btn transaction-btn-delete"
                            aria-label="Delete transaction"
                            onClick={() =>
                              handleDeleteTransaction(transaction._id)
                            }
                          >
                            <MdDelete />
                            <span className="transaction-btn-text">Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      {editingId && (
        <div className="edit-overlay" onClick={closeEdit}>
          <form
            className="edit-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUpdateTransaction}
          >
            <h2 id="edit-title">Edit transaction</h2>

            <div className="edit-toggle">
              <button
                type="button"
                className={type === "expense" ? "active" : ""}
                onClick={() => handleTypeChange("expense")}
              >
                Expense
              </button>
              <button
                type="button"
                className={type === "income" ? "active" : ""}
                onClick={() => handleTypeChange("income")}
              >
                Income
              </button>
            </div>

            <div className="edit-field">
              <label htmlFor="edit-amount">Amount</label>
              <input
                type="number"
                id="edit-amount"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="₦100.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="edit-field">
              <label htmlFor="edit-description">Description</label>
              <input
                type="text"
                id="edit-description"
                placeholder="What was it for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="edit-row">
              <div className="edit-field">
                <label htmlFor="edit-category">Category</label>
                <select
                  id="edit-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES[type].map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="edit-field">
                <label htmlFor="edit-date">Date</label>
                <input
                  type="date"
                  id="edit-date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {editError && (
              <p className="edit-error" role="alert">
                {editError}
              </p>
            )}

            <div className="edit-actions">
              <button
                type="button"
                className="edit-btn edit-btn-cancel"
                onClick={closeEdit}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="edit-btn edit-btn-submit"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Transactions;
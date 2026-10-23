"""Expense model alias for BudgetItem."""

from app.models.budget_item import BudgetItem

# Canonical alias for compatibility with expense-oriented workflows and file structure
Expense = BudgetItem

__all__ = ["BudgetItem", "Expense"]

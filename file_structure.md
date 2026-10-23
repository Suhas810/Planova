
planova/
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── images/
│   │
│   ├── src/
│   │   ├── assets/
│   │   │   ├── images/
│   │   │   └── icons/
│   │   │
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Spinner.tsx
│   │   │   │   └── EmptyState.tsx
│   │   │   │
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── AppLayout.tsx
│   │   │   │   └── MobileNavigation.tsx
│   │   │   │
│   │   │   └── common/
│   │   │       ├── ErrorMessage.tsx
│   │   │       ├── ConfirmDialog.tsx
│   │   │       └── PageHeader.tsx
│   │   │
│   │   ├── features/
│   │   │   ├── events/
│   │   │   │   ├── components/
│   │   │   │   │   ├── EventForm.tsx
│   │   │   │   │   ├── EventCard.tsx
│   │   │   │   │   └── EventTypeSelector.tsx
│   │   │   │   └── eventService.ts
│   │   │   │
│   │   │   ├── planner/
│   │   │   │   ├── components/
│   │   │   │   │   ├── PlannerForm.tsx
│   │   │   │   │   ├── GeneratedPlan.tsx
│   │   │   │   │   ├── RecommendationList.tsx
│   │   │   │   │   └── RegenerateSection.tsx
│   │   │   │   └── plannerService.ts
│   │   │   │
│   │   │   ├── budget/
│   │   │   │   ├── components/
│   │   │   │   │   ├── BudgetSummary.tsx
│   │   │   │   │   ├── BudgetChart.tsx
│   │   │   │   │   ├── ExpenseTable.tsx
│   │   │   │   │   └── ExpenseForm.tsx
│   │   │   │   └── budgetService.ts
│   │   │   │
│   │   │   ├── timeline/
│   │   │   │   ├── components/
│   │   │   │   │   ├── TimelineView.tsx
│   │   │   │   │   ├── TaskChecklist.tsx
│   │   │   │   │   └── TaskForm.tsx
│   │   │   │   └── taskService.ts
│   │   │   │
│   │   │   └── vendors/
│   │   │       ├── components/
│   │   │       │   ├── VendorList.tsx
│   │   │       │   ├── VendorCard.tsx
│   │   │       │   └── VendorForm.tsx
│   │   │       └── vendorService.ts
│   │   │
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── CreateEventPage.tsx
│   │   │   ├── EventDetailsPage.tsx
│   │   │   ├── SettingsPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── useEvents.ts
│   │   │   ├── useTasks.ts
│   │   │   └── useBudget.ts
│   │   │
│   │   ├── services/
│   │   │   ├── apiClient.ts
│   │   │   └── exportService.ts
│   │   │
│   │   ├── types/
│   │   │   ├── event.ts
│   │   │   ├── planner.ts
│   │   │   ├── budget.ts
│   │   │   ├── task.ts
│   │   │   └── vendor.ts
│   │   │
│   │   ├── lib/
│   │   │   ├── formatCurrency.ts
│   │   │   ├── dateUtils.ts
│   │   │   └── validators.ts
│   │   │
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   │
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── router.py
│   │   │   └── routes/
│   │   │       ├── health.py
│   │   │       ├── events.py
│   │   │       ├── planner.py
│   │   │       ├── expenses.py
│   │   │       ├── tasks.py
│   │   │       └── vendors.py
│   │   │
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── logging.py
│   │   │   └── security.py
│   │   │
│   │   ├── schemas/
│   │   │   ├── event.py
│   │   │   ├── planner.py
│   │   │   ├── expense.py
│   │   │   ├── task.py
│   │   │   └── vendor.py
│   │   │
│   │   ├── models/
│   │   │   ├── event.py
│   │   │   ├── expense.py
│   │   │   ├── task.py
│   │   │   └── vendor.py
│   │   │
│   │   ├── services/
│   │   │   ├── planner_service.py
│   │   │   ├── budget_service.py
│   │   │   ├── timeline_service.py
│   │   │   ├── export_service.py
│   │   │   └── ai/
│   │   │       ├── __init__.py
│   │   │       ├── base.py
│   │   │       ├── huggingface_provider.py
│   │   │       ├── prompts.py
│   │   │       └── output_parser.py
│   │   │
│   │   ├── repositories/
│   │   │   ├── event_repository.py
│   │   │   ├── expense_repository.py
│   │   │   ├── task_repository.py
│   │   │   └── vendor_repository.py
│   │   │
│   │   ├── db/
│   │   │   ├── session.py
│   │   │   └── base.py
│   │   │
│   │   └── utils/
│   │       ├── dates.py
│   │       └── money.py
│   │
│   ├── tests/
│   │   ├── test_health.py
│   │   ├── test_planner.py
│   │   ├── test_budget.py
│   │   └── test_events.py
│   │
│   ├── .env
│   ├── .env.example
│   ├── requirements.txt
│   └── pyproject.toml
│
├── database/
│   ├── migrations/
│   │   ├── 001_create_events.sql
│   │   ├── 002_create_expenses.sql
│   │   ├── 003_create_tasks.sql
│   │   ├── 004_create_vendors.sql
│   │   └── 005_add_security_policies.sql
│   │
│   ├── seeds/
│   │   └── development_seed.sql
│   │
│   ├── schema.sql
│   └── README.md
│
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── database.md
│   ├── setup.md
│   └── demo-script.md
│
├── .gitignore
├── .editorconfig
├── .env.example
├── README.md
├── LICENSE
└── docker-compose.yml

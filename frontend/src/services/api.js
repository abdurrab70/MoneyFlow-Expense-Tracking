import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    credentials: 'include',
  }),
  tagTypes: ['Auth', 'Transactions', 'Notes', 'Reports', 'Admin', 'Loans'],
  endpoints: (builder) => ({
    me: builder.query({ query: () => '/auth/me', providesTags: ['Auth'] }),
    signup: builder.mutation({ query: (body) => ({ url: '/auth/signup', method: 'POST', body }), invalidatesTags: ['Auth'] }),
    login: builder.mutation({ query: (body) => ({ url: '/auth/login', method: 'POST', body }), invalidatesTags: ['Auth'] }),
    googleLogin: builder.mutation({ query: (credential) => ({ url: '/auth/google', method: 'POST', body: { credential } }), invalidatesTags: ['Auth'] }),
    forgotPassword: builder.mutation({ query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }) }),
    resetPassword: builder.mutation({ query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }), invalidatesTags: ['Auth'] }),
    logout: builder.mutation({ query: () => ({ url: '/auth/logout', method: 'POST' }), invalidatesTags: ['Auth'] }),

    loans: builder.query({ query: () => '/loans', providesTags: ['Loans'] }),
    addLoan: builder.mutation({ query: (body) => ({ url: '/loans', method: 'POST', body }), invalidatesTags: ['Loans', 'Reports'] }),
    addLoanRepayment: builder.mutation({ query: ({ id, ...body }) => ({ url: `/loans/${id}/repay`, method: 'POST', body }), invalidatesTags: ['Loans', 'Reports'] }),
    deleteLoan: builder.mutation({ query: (id) => ({ url: `/loans/${id}`, method: 'DELETE' }), invalidatesTags: ['Loans', 'Reports'] }),

    transactions: builder.query({ query: (params = {}) => ({ url: '/transactions', params }), providesTags: ['Transactions'] }),
    addTransaction: builder.mutation({ query: (body) => ({ url: '/transactions', method: 'POST', body }), invalidatesTags: ['Transactions', 'Reports'] }),
    updateTransaction: builder.mutation({ query: ({ id, ...body }) => ({ url: `/transactions/${id}`, method: 'PATCH', body }), invalidatesTags: ['Transactions', 'Reports'] }),
    deleteTransaction: builder.mutation({ query: (id) => ({ url: `/transactions/${id}`, method: 'DELETE' }), invalidatesTags: ['Transactions', 'Notes', 'Reports'] }),

    notes: builder.query({ query: () => '/notes', providesTags: ['Notes'] }),
    addNote: builder.mutation({ query: (body) => ({ url: '/notes', method: 'POST', body }), invalidatesTags: ['Notes'] }),
    updateNote: builder.mutation({ query: ({ id, ...body }) => ({ url: `/notes/${id}`, method: 'PATCH', body }), invalidatesTags: ['Notes', 'Transactions', 'Reports'] }),
    // Explicit desired state prevents blind-toggle retries from reversing the user's action.
    toggleNote: builder.mutation({ query: ({ id, isCompleted }) => ({ url: `/notes/${id}/toggle`, method: 'PATCH', body: { isCompleted } }), invalidatesTags: ['Notes', 'Transactions', 'Reports'] }),
    deleteNote: builder.mutation({ query: (id) => ({ url: `/notes/${id}`, method: 'DELETE' }), invalidatesTags: ['Notes', 'Transactions'] }),
    clearNotes: builder.mutation({ query: () => ({ url: '/notes', method: 'DELETE' }), invalidatesTags: ['Notes', 'Transactions'] }),

    summary: builder.query({ query: () => '/reports/summary?timeZone=Asia%2FDhaka', providesTags: ['Reports'] }),
    dailyReport: builder.query({ query: (date) => `/reports/daily?date=${date}&timeZone=Asia%2FDhaka` }),
    monthlyReport: builder.query({ query: ({ year, month }) => `/reports/monthly?year=${year}&month=${month}&timeZone=Asia%2FDhaka`, providesTags: ['Reports'] }),
    yearlyReport: builder.query({ query: (year) => `/reports/yearly?year=${year}&timeZone=Asia%2FDhaka`, providesTags: ['Reports'] }),
    adminOverview: builder.query({ query: () => '/admin/overview', providesTags: ['Admin'] }),
  }),
});

export const {
  useMeQuery, useSignupMutation, useLoginMutation, useGoogleLoginMutation, useLogoutMutation, useForgotPasswordMutation, useResetPasswordMutation,
  useLoansQuery, useAddLoanMutation, useAddLoanRepaymentMutation, useDeleteLoanMutation,
  useTransactionsQuery, useAddTransactionMutation, useUpdateTransactionMutation, useDeleteTransactionMutation,
  useNotesQuery, useAddNoteMutation, useUpdateNoteMutation, useToggleNoteMutation, useDeleteNoteMutation, useClearNotesMutation,
  useSummaryQuery, useDailyReportQuery, useMonthlyReportQuery, useYearlyReportQuery, useAdminOverviewQuery,
} = api;

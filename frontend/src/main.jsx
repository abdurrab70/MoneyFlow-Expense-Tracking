import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import { store } from "./app/store.js";
import "./styles/tailwind.css";
import "./styles/index.css";
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
        <Toaster
          position="top-right"
          toastOptions={{ className: "moneyflow-toast", duration: 3000 }}
        />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);

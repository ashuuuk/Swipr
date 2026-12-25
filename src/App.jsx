import { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2800,
          style: {
            background: "var(--background)",
            color: "var(--text)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
            fontSize: "14px",
          },
          success: {
            iconTheme: {
              primary: "var(--primary)",
              secondary: "var(--text)",
            },
          },
        }}
      />
      <AppRoutes />
    </>
  );
}
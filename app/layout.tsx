import "./globals.css";

export const metadata = {
  title: "Vehicle Import — Frontend",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-900 antialiased text-white">{children}</body>
    </html>
  );
}

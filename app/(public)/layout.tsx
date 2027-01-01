import { AppCoScripts } from "@/components/AppCoScripts";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* AppCo CSS Libraries */}
      <link rel="stylesheet" href="/assets/bootstrap.min.css" />
      <link rel="stylesheet" href="/assets/themify-icons.css" />
      <link rel="stylesheet" href="/assets/animate.min.css" />
      <link rel="stylesheet" href="/assets/magnific-popup.css" />
      <link rel="stylesheet" href="/assets/owl.carousel.min.css" />
      <link rel="stylesheet" href="/assets/owl.theme.default.min.css" />
      <link rel="stylesheet" href="/assets/style.css" />
      <link rel="stylesheet" href="/assets/responsive.css" />

      {children}

      {/* Load legacy AppCo JS sequentially on the client (landing route only) */}
      <AppCoScripts />
    </>
  );
}

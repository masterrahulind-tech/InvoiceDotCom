import { getSession } from "@/lib/auth";
import { AppCoScripts } from "@/components/AppCoScripts";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <>
      {session && (
        <style>{`
          a[href="/signup"] {
            display: none !important;
          }
        `}</style>
      )}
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

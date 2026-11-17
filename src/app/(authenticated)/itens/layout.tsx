type ItemsLayoutProps = {
  children: React.ReactNode;
  modal: React.ReactNode;
};

export default function ItemsLayout({ children, modal }: ItemsLayoutProps) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}

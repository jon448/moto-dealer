import BottomNav from "./BottomNav";
import TopBar from "./TopBar";

const CustomerLayout = ({ title, showActions = true, children }) => (
  <div className="customer-app">
    <TopBar title={title} showActions={showActions} />
    <main className="page-shell">{children}</main>
    <BottomNav />
  </div>
);

export default CustomerLayout;

import AdminLayout from '../admin/AdminLayout';
import DashboardTabs from '../../components/DashboardTabs';
import LabShellCard from '../../components/lab/LabShellCard';

export default function AdminLabShell() {
  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <DashboardTabs role="admin" />
        <LabShellCard />
      </div>
    </AdminLayout>
  );
}

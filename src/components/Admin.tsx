import React, { useState } from 'react';
import { AppState, UserRole, Employee, Shift, ShiftModule, TimeLog, TravelRequest } from '../types'; 
import { db } from '../firebase';
import { doc, updateDoc, setDoc, deleteDoc } from 'firebase/firestore'; 
import { Check, X, Download, Users, Calendar, DollarSign, Plus, Save, Edit2, Settings, Trash2, Briefcase, Plane } from 'lucide-react';

interface AdminProps {
  state: AppState;
  currentUserEmail: string;
  role: UserRole;
}

export const Admin: React.FC<AdminProps> = ({ state, currentUserEmail, role }) => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'staff' | 'schedule' | 'budget' | 'config' | 'cpa'>('approvals');
  
  // MODAL & EDIT STATES [cite: 6, 7, 8, 9]
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [newShift, setNewShift] = useState<Partial<Shift>>({
    name: '', plannedStart: '', plannedEnd: '', plannedBudget: 0, modules: []
  });
  const [editingEmp, setEditingEmp] = useState<string | null>(null);
  const [editEmpForm, setEditEmpForm] = useState<Partial<Employee>>({});
  const [editingShift, setEditingShift] = useState<number | null>(null);
  const [editShiftForm, setEditShiftForm] = useState<Partial<Shift>>({});
  const [newUser, setNewUser] = useState({ firstName: '', lastName: '', email: '', role: 'EMPLOYEE' as UserRole, wage: 0, companyName: '' });

  // FIXED: Approve with "Smart" Spend Logic [cite: 11, 14, 16, 17]
  const handleApprove = async (collectionName: string, id: string, status: string) => {
    await updateDoc(doc(db, collectionName, id), { status });
    if (status === 'Approved') {
      try {
        const financialRef = doc(db, 'system', 'financials');
        let spendToAdd = 0;
        if (collectionName === 'timeLogs') {
          const log = state.timeLogs.find(l => l.id === id);
          if (log) {
            const staff = state.employees.find(e => e.id === log.employeeId);
            if (staff?.plannedProgramBudget && staff?.fteOperationalHours) {
              const allocatedRate = staff.plannedProgramBudget / staff.fteOperationalHours;
              spendToAdd = (log.actualHours * allocatedRate) + (log.equipmentCost || 0) + (log.suppliesCost || 0);
            }
          }
        }
        if (collectionName === 'travelRequests') {
          const travel = state.travelRequests.find(t => t.id === id);
          if (travel) spendToAdd = travel.totalReimbursement;
        }
        if (spendToAdd > 0) {
          await updateDoc(financialRef, { totalActualSpend: (state as any).totalActualSpend + spendToAdd });
        }
      } catch (err) { console.error(err); }
    }
  };

  // FIXED: Add Member Logic [cite: 22, 23, 24]
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.email || !newUser.firstName) return alert("Missing required fields");
    try {
      await setDoc(doc(db, 'employees', newUser.email), {
        ...newUser, id: newUser.email, plannedProgramBudget: 0, fteOperationalHours: 0   
      });
      setNewUser({ firstName: '', lastName: '', email: '', role: 'EMPLOYEE' as UserRole, wage: 0, companyName: '' });
      alert("Member added successfully!");
    } catch (error) { console.error("Error adding user:", error); }
  };

  const saveEmpEdit = async () => {
    if(!editingEmp) return;
    await updateDoc(doc(db, 'employees', editingEmp), editEmpForm);
    setEditingEmp(null);
  };

  const saveShiftEdit = async () => {
    if(!editingShift) return;
    await updateDoc(doc(db, 'shifts', editingShift.toString()), editShiftForm);
    setEditingShift(null);
  };

  // FIXED: QuickBooks CPA Export 
  const generateCPAExport = () => {
    const headers = ["Type", "Week Ending", "Employee", "Role", "Category", "Labor Cost", "Equipment", "Supplies", "Travel", "Total"];
    const rows = state.timeLogs.filter(l => l.status === 'Approved').map(l => {
      const emp = state.employees.find(e => e.id === l.employeeId);
      const rate = (emp?.plannedProgramBudget && emp?.fteOperationalHours) ? (emp.plannedProgramBudget / emp.fteOperationalHours) : (emp?.wage || 0);
      const labor = l.actualHours * rate;
      return ["PAYROLL", l.weekEnding, `${emp?.firstName} ${emp?.lastName}`, emp?.role, l.budgetCategory, labor, l.equipmentCost || 0, l.suppliesCost || 0, 0, labor + (l.equipmentCost || 0) + (l.suppliesCost || 0)];
    });
    const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    window.open(encodeURI(csvContent));
  };

  const isAdmin = role === 'ADMIN' || role === 'MASTER_ADMIN';
  const isManager = role === 'MANAGER';
  const pendingLogs = state.timeLogs.filter(l => isAdmin ? (l.status === 'Pending' || l.status === 'Pending Manager') : isManager ? l.status === 'Pending Manager' : false);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex flex-wrap gap-2 bg-white dark:bg-ramp-surface p-2 rounded shadow no-print">
        {['approvals', 'staff', 'schedule', 'budget', 'config', 'cpa'].map(t => (
          <button key={t} onClick={()=>setActiveTab(t as any)} className={`capitalize px-4 py-2 rounded font-bold ${activeTab===t ? 'bg-black text-white' : 'text-gray-500'}`}>{t === 'staff' ? 'Staff & Partners' : t}</button>
        ))}
      </div>

      {activeTab === 'staff' && (
        <div className="bg-white dark:bg-ramp-surface p-6 rounded shadow border-l-4 border-ramp-gold">
          <h3 className="font-bold mb-4 dark:text-white">Add Team Member</h3>
          <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-6 gap-4"> 
            <div><label className="text-[10px] font-bold text-gray-500 uppercase">First Name</label><input value={newUser.firstName} onChange={e=>setNewUser({...newUser, firstName:e.target.value})} className="w-full p-2 bg-gray-50 dark:bg-black border border-gray-300 dark:border-gray-700 rounded dark:text-white" /></div>
            <div><label className="text-[10px] font-bold text-gray-500 uppercase">Email</label><input value={newUser.email} onChange={e=>setNewUser({...newUser, email:e.target.value})} className="w-full p-2 bg-gray-50 dark:bg-black border border-gray-300 dark:border-gray-700 rounded dark:text-white" /></div>
            <div><label className="text-[10px] font-bold text-gray-500 uppercase">Role</label><select value={newUser.role} onChange={e=>setNewUser({...newUser, role:e.target.value as UserRole})} className="w-full p-2 bg-gray-50 dark:bg-black border rounded dark:text-white"><option value="EMPLOYEE">Employee</option><option value="ADMIN">Admin</option></select></div>
            <button className="bg-ramp-gold text-black font-bold h-10 self-end rounded">Add Member</button>
          </form>
        </div>
      )}

      {activeTab === 'schedule' && (
        <div className="space-y-6">
           {state.shifts.map(shift => (
              <div key={shift.id} className="bg-white dark:bg-ramp-surface p-6 rounded shadow border dark:border-gray-700">
                {editingShift === shift.id ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                       <div><label className="text-[10px] font-bold uppercase text-blue-500">Actual Start</label><input type="date" value={editShiftForm.actualStart || ''} onChange={e=>setEditShiftForm({...editShiftForm, actualStart: e.target.value})} className="w-full p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded dark:text-white" /></div>
                       <div><label className="text-[10px] font-bold uppercase text-blue-500">Actual End</label><input type="date" value={editShiftForm.actualEnd || ''} onChange={e=>setEditShiftForm({...editShiftForm, actualEnd: e.target.value})} className="w-full p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 rounded dark:text-white" /></div>
                    </div>
                    <button onClick={saveShiftEdit} className="px-6 py-2 bg-green-500 text-white font-bold rounded flex items-center gap-2"><Save size={16}/> Save Changes</button>
                  </div>
                ) : (
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold dark:text-white">{shift.name}</h3>
                    <button onClick={()=>{setEditingShift(shift.id); setEditShiftForm(shift);}} className="text-blue-500"><Edit2 size={16}/></button>
                  </div>
                )}
              </div>
           ))}
        </div>
      )}
    </div>
  );
};
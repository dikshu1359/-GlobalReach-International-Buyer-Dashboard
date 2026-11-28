import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ListTodo,
  Plus,
  Trash2,
  Workflow,
} from 'lucide-react';
import {
  TaskPriority,
  TaskStatus,
  WorkflowActionType,
  WorkflowTriggerType,
} from '../types/platform';
import { useGlobalReach } from '../context/GlobalReachContext';

const TRIGGER_LABELS: Record<WorkflowTriggerType, string> = {
  HIGH_PRIORITY_OPPORTUNITY: 'When High/Critical Opportunity Created',
  BUYER_FOLLOWUP_DUE: 'When Buyer Added With Follow-Up Date',
  LEAD_STAGE_INTERESTED: 'When Buyer Moves to Interested / Negotiation',
  LEAD_STAGE_CONVERTED: 'When Buyer Moves to Converted',
};

const ACTION_LABELS: Record<WorkflowActionType, string> = {
  CREATE_FOLLOWUP_TASK: 'Create Automated Follow-Up Task + Notification',
  CREATE_NOTIFICATION: 'Send Workspace Notification Alert',
  GENERATE_DRAFT_REMINDER: 'Queue Outreach Reminder Notification',
};

export const WorkflowAutomationView: React.FC = () => {
  const {
    tasks,
    workflowRules,
    notifications,
    buyers,
    createTask,
    updateTaskStatus,
    deleteTask,
    createWorkflowRule,
    toggleWorkflowRule,
    deleteWorkflowRule,
    markNotificationRead,
  } = useGlobalReach();

  const [tab, setTab] = useState<'tasks' | 'rules' | 'reminders'>('tasks');

  // New Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskDueDate, setTaskDueDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  );
  const [relatedBuyerId, setRelatedBuyerId] = useState('');
  const [dependsOnTaskId, setDependsOnTaskId] = useState('');
  const [taskError, setTaskError] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);

  // New Rule state
  const [ruleName, setRuleName] = useState('');
  const [triggerType, setTriggerType] = useState<WorkflowTriggerType>(
    'HIGH_PRIORITY_OPPORTUNITY',
  );
  const [actionType, setActionType] = useState<WorkflowActionType>(
    'CREATE_FOLLOWUP_TASK',
  );
  const [creatingRule, setCreatingRule] = useState(false);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setTaskError('');
    if (!taskTitle.trim()) {
      setTaskError('Enter a task title.');
      return;
    }
    setCreatingTask(true);
    try {
      await createTask({
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        priority: taskPriority,
        dueDate: taskDueDate,
        relatedBuyerId,
        dependsOnTaskId,
      });
      setTaskTitle('');
      setTaskDesc('');
      setDependsOnTaskId('');
    } finally {
      setCreatingTask(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;
    setCreatingRule(true);
    try {
      await createWorkflowRule({
        name: ruleName.trim(),
        triggerType,
        actionType,
        enabled: true,
      });
      setRuleName('');
    } finally {
      setCreatingRule(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: TaskStatus) => {
    setTaskError('');
    const result = await updateTaskStatus(id, nextStatus);
    if (!result.ok && result.error) {
      setTaskError(result.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="bg-white rounded-2xl border border-indigo-100 p-2 inline-flex flex-wrap gap-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setTab('tasks')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'tasks'
              ? 'bg-[#635BFF] text-white'
              : 'text-[#252447] hover:bg-[#F3F1FF]'
          }`}
        >
          <ListTodo size={14} />
          Follow-Up Tasks ({tasks.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'rules'
              ? 'bg-[#635BFF] text-white'
              : 'text-[#252447] hover:bg-[#F3F1FF]'
          }`}
        >
          <Workflow size={14} />
          Automation Rules ({workflowRules.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reminders')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'reminders'
              ? 'bg-[#635BFF] text-white'
              : 'text-[#252447] hover:bg-[#F3F1FF]'
          }`}
        >
          <Bell size={14} />
          Triggered Alerts ({notifications.length})
        </button>
      </div>

      {taskError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2"
        >
          <AlertCircle size={15} />
          {taskError}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateTask}
            className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
          >
            <h2 className="text-sm font-bold text-[#252447]">
              Create Follow-Up Task
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Task Title *
              </label>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Verify sponsor license certificate"
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Priority
                </label>
                <select
                  value={taskPriority}
                  onChange={(e) =>
                    setTaskPriority(e.target.value as TaskPriority)
                  }
                  className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Related Buyer (Optional)
              </label>
              <select
                value={relatedBuyerId}
                onChange={(e) => setRelatedBuyerId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="">None</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.companyName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Prerequisite Task Dependency (Optional)
              </label>
              <select
                value={dependsOnTaskId}
                onChange={(e) => setDependsOnTaskId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                <option value="">No prerequisite</option>
                {tasks
                  .filter((t) => t.status !== 'Completed')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Notes
              </label>
              <textarea
                rows={2}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Instructions or deliverables..."
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              disabled={creatingTask}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-50"
            >
              <Plus size={14} />
              {creatingTask ? 'Adding Task...' : 'Add Task'}
            </button>
          </form>

          <section className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#252447]">
              Task Queue ({tasks.length})
            </h3>
            {tasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No tasks queued yet. Create one manually or trigger an automation rule by adding a High-Priority Opportunity or Buyer Follow-Up Date.
              </div>
            ) : (
              <div className="space-y-2.5">
                {tasks.map((t) => {
                  const dep = t.dependsOnTaskId
                    ? tasks.find((x) => x.id === t.dependsOnTaskId)
                    : null;
                  return (
                    <div
                      key={t.id}
                      className="p-3.5 rounded-xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#252447]">
                            {t.title}
                          </span>
                          {t.isAutomated && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E9E4FF] text-[#635BFF]">
                              Automated Rule
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F5F4FF] text-slate-700">
                            {t.priority}
                          </span>
                        </div>
                        {t.description && (
                          <p className="text-xs text-slate-600">{t.description}</p>
                        )}
                        <div className="text-[11px] text-slate-400">
                          Due: {t.dueDate || 'Unscheduled'}
                          {dep ? ` · Depends on: "${dep.title}" (${dep.status})` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={t.status}
                          aria-label={`Status for ${t.title}`}
                          onChange={(e) =>
                            handleStatusChange(t.id, e.target.value as TaskStatus)
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold bg-[#F5F4FF] border border-indigo-200 rounded-xl"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          title="Delete task"
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateRule}
            className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3.5"
          >
            <h2 className="text-sm font-bold text-[#252447]">
              Create Automation Rule
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rule Name *
              </label>
              <input
                type="text"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Executive Follow-up on Negotiation"
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Trigger Condition
              </label>
              <select
                value={triggerType}
                onChange={(e) =>
                  setTriggerType(e.target.value as WorkflowTriggerType)
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {(Object.keys(TRIGGER_LABELS) as WorkflowTriggerType[]).map((k) => (
                  <option key={k} value={k}>
                    {TRIGGER_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Automated Action
              </label>
              <select
                value={actionType}
                onChange={(e) =>
                  setActionType(e.target.value as WorkflowActionType)
                }
                className="w-full px-3 py-2 text-xs bg-[#F5F4FF] border border-indigo-200 rounded-xl"
              >
                {(Object.keys(ACTION_LABELS) as WorkflowActionType[]).map((k) => (
                  <option key={k} value={k}>
                    {ACTION_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creatingRule || !ruleName.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#635BFF] text-white text-xs font-semibold hover:bg-[#5249F5] disabled:opacity-40"
            >
              <Plus size={14} />
              {creatingRule ? 'Saving Rule...' : 'Save Rule'}
            </button>
          </form>

          <section className="lg:col-span-2 bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#252447]">
              Configured Workflow Rules
            </h3>
            <div className="space-y-3">
              {workflowRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-4 rounded-xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#252447]">
                      {rule.name}
                    </div>
                    <div className="text-[11px] text-[#635BFF] mt-0.5">
                      {TRIGGER_LABELS[rule.triggerType]} → {ACTION_LABELS[rule.actionType]}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 font-mono">
                      Executions: {rule.executionCount}
                      {rule.lastTriggeredAt
                        ? ` · Last triggered ${rule.lastTriggeredAt}`
                        : ' · Never triggered yet'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleWorkflowRule(rule.id, !rule.enabled)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        rule.enabled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rule.enabled ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWorkflowRule(rule.id)}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                      title="Delete rule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'reminders' && (
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#252447]">
            Automated Trigger & Notification History
          </h3>
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No workflow notifications triggered yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-xl border border-indigo-100 bg-[#F5F4FF]/70 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#252447]">
                      {n.title}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {n.message}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {n.createdAt.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                  {!n.read ? (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs font-semibold text-[#635BFF]"
                    >
                      Mark Read
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                      <CheckCircle2 size={13} />
                      Read
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

import { ACCEPTED_PROOF_PHOTO_TYPES } from "@/lib/activity/constants";
import { getDefaultActivityTimestamp } from "@/lib/activity/rules";
import { FormSubmitButton } from "@/components/form-submit-button";
import { RequiredMark } from "@/components/ui/required-mark";
import { createActivityLogAction } from "@/server/activity-log-actions";
import type { LoggableGoal } from "@/server/activity-logs";

type ActivityLogFormProps = {
  goals: LoggableGoal[];
  submissionId: string;
};

export function ActivityLogForm({ goals, submissionId }: ActivityLogFormProps) {
  if (goals.length === 0) {
    return (
      <section className="rounded-lg border border-violet-400 bg-violet-100/95 p-6 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-violet-700">
          No active goals
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          Create a weekly goal first
        </h2>
      </section>
    );
  }

  return (
    <form
      action={createActivityLogAction}
      className="space-y-4"
      encType="multipart/form-data"
    >
      <input name="submissionId" type="hidden" value={submissionId} />

      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">
          Goal
          <RequiredMark />
        </span>
        <select
          className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          name="weeklyGoalId"
          required
        >
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title} - {goal.category}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Amount
            <RequiredMark />
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            min="0.01"
            name="amount"
            required
            step="0.01"
            type="number"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            Start time
            <RequiredMark />
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={getDefaultActivityTimestamp()}
            name="activityTimestamp"
            required
            type="datetime-local"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-violet-900">
            End time
            <RequiredMark />
          </span>
          <input
            className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
            defaultValue={getDefaultActivityTimestamp()}
            name="endTimestamp"
            required
            type="datetime-local"
          />
        </label>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">
          Proof photo
          <RequiredMark />
        </span>
        <input
          accept={ACCEPTED_PROOF_PHOTO_TYPES.join(",")}
          className="w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base file:mr-3 file:rounded-md file:border-0 file:bg-violet-800 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-violet-50"
          name="proofPhoto"
          required
          type="file"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-violet-900">Note</span>
        <textarea
          className="min-h-24 w-full rounded-md border border-violet-400 bg-violet-200/60 px-3 py-2 text-base outline-none transition placeholder:text-violet-500 focus:border-violet-800 focus:ring-2 focus:ring-violet-800/15"
          name="note"
        />
      </label>

      <FormSubmitButton pendingLabel="Logging...">
        Log activity
      </FormSubmitButton>
    </form>
  );
}

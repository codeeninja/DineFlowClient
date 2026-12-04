import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { expenseFormSchema, type ExpenseFormValues } from '@/validation/inventorySchemas'
import { useCreateExpense, useUpdateExpense } from '@/hooks/useInventory'
import type { Expense, ExpenseCategory } from '@/types/inventory'

const CATEGORIES: ExpenseCategory[] = ['rent', 'electricity', 'water', 'maintenance', 'salary', 'marketing', 'other']

export function ExpenseFormDialog({
  restaurantId,
  open,
  onOpenChange,
  expense,
}: {
  restaurantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  expense?: Expense | null
}) {
  const isEditing = !!expense
  const createExpense = useCreateExpense(restaurantId)
  const updateExpense = useUpdateExpense(restaurantId)
  const pending = createExpense.isPending || updateExpense.isPending

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      title: '',
      category: 'other',
      amount: 0,
      paidTo: '',
      expenseDate: new Date().toISOString().slice(0, 10),
      description: '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        title: expense?.title ?? '',
        category: expense?.category ?? 'other',
        amount: expense?.amount ?? 0,
        paidTo: expense?.paidTo ?? '',
        expenseDate: expense?.expenseDate ?? new Date().toISOString().slice(0, 10),
        description: expense?.description ?? '',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expense])

  async function onSubmit(values: ExpenseFormValues) {
    try {
      const payload = {
        title: values.title,
        category: values.category,
        amount: values.amount,
        paidTo: values.paidTo || null,
        expenseDate: values.expenseDate,
        description: values.description || null,
      }
      if (isEditing && expense) {
        await updateExpense.mutateAsync({ expenseId: expense.id, payload })
        toast.success('Expense updated')
      } else {
        await createExpense.mutateAsync(payload)
        toast.success('Expense added')
      }
      onOpenChange(false)
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.error?.message : undefined
      form.setError('title', { message: message ?? 'Something went wrong. Please try again.' })
      toast.error(message ?? 'Something went wrong. Please try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit expense' : 'New expense'}</DialogTitle>
          <DialogDescription>A simple operational-cost log (rent, utilities, salaries, etc).</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expense-title">Title</Label>
            <Input id="expense-title" {...form.register('title')} />
            {form.formState.errors.title && (
              <p className="text-sm font-medium text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expense-category">Category</Label>
              <Select id="expense-category" {...form.register('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-amount">Amount</Label>
              <Input id="expense-amount" type="number" step="0.01" min={0} {...form.register('amount', { valueAsNumber: true })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expense-paid-to">Paid to (optional)</Label>
              <Input id="expense-paid-to" {...form.register('paidTo')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-date">Date</Label>
              <Input id="expense-date" type="date" {...form.register('expenseDate')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expense-description">Description (optional)</Label>
            <Textarea id="expense-description" rows={2} {...form.register('description')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Add expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

import { useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  Pencil,
  Plus,
  Receipt,
  SlidersHorizontal,
  Truck,
  UtensilsCrossed,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/dashboard/PageHeader'
import { NoAccessState } from '@/components/dashboard/NoAccessState'
import { cn } from '@/lib/utils'
import { toast, getErrorMessage } from '@/lib/toast'
import { useCurrentRestaurant } from '@/store/authStore'
import { useCanManageInventory, useCanViewInventory } from '@/hooks/useInventoryPermissions'
import {
  useSuppliers,
  useIngredients,
  useLowStockIngredients,
  useDeleteSupplier,
  useDeleteIngredient,
  usePurchaseOrders,
  useUpdatePurchaseOrderStatus,
  useReceivePurchaseOrder,
  useExpenses,
  useDeleteExpense,
} from '@/hooks/useInventory'
import { SupplierFormDialog } from '@/components/inventory/SupplierFormDialog'
import { IngredientFormDialog } from '@/components/inventory/IngredientFormDialog'
import { AdjustStockDialog } from '@/components/inventory/AdjustStockDialog'
import { RecipeDialog } from '@/components/inventory/RecipeDialog'
import { PurchaseOrderFormDialog } from '@/components/inventory/PurchaseOrderFormDialog'
import { ExpenseFormDialog } from '@/components/inventory/ExpenseFormDialog'
import type { Expense, Ingredient, PurchaseOrder, Supplier } from '@/types/inventory'

type Tab = 'ingredients' | 'suppliers' | 'purchase-orders' | 'expenses'

const TABS: Array<{ id: Tab; label: string; icon: typeof Boxes }> = [
  { id: 'ingredients', label: 'Ingredients', icon: Boxes },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'purchase-orders', label: 'Purchase orders', icon: ClipboardList },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
]

const PO_STATUS_VARIANT: Record<PurchaseOrder['status'], 'secondary' | 'accent' | 'default' | 'destructive'> = {
  draft: 'secondary',
  ordered: 'accent',
  received: 'default',
  cancelled: 'destructive',
}

export default function InventoryPage() {
  const restaurant = useCurrentRestaurant()
  const canManage = useCanManageInventory()
  const canView = useCanViewInventory()
  const [tab, setTab] = useState<Tab>('ingredients')

  const restaurantId = canView ? restaurant?.id : undefined
  const { data: suppliers, isLoading: suppliersLoading } = useSuppliers(restaurantId)
  const { data: ingredients, isLoading: ingredientsLoading } = useIngredients(restaurantId)
  const { data: lowStock } = useLowStockIngredients(restaurantId)
  const { data: purchaseOrders, isLoading: poLoading } = usePurchaseOrders(restaurantId)
  const { data: expenses, isLoading: expensesLoading } = useExpenses(restaurantId)

  const deleteSupplier = useDeleteSupplier(restaurantId)
  const deleteIngredient = useDeleteIngredient(restaurantId)
  const updatePoStatus = useUpdatePurchaseOrderStatus(restaurantId)
  const receivePo = useReceivePurchaseOrder(restaurantId)
  const deleteExpense = useDeleteExpense(restaurantId)

  const [supplierForm, setSupplierForm] = useState<{ open: boolean; supplier: Supplier | null }>({
    open: false,
    supplier: null,
  })
  const [ingredientForm, setIngredientForm] = useState<{ open: boolean; ingredient: Ingredient | null }>({
    open: false,
    ingredient: null,
  })
  const [adjustTarget, setAdjustTarget] = useState<Ingredient | null>(null)
  const [recipeDialogOpen, setRecipeDialogOpen] = useState(false)
  const [poFormOpen, setPoFormOpen] = useState(false)
  const [expenseForm, setExpenseForm] = useState<{ open: boolean; expense: Expense | null }>({
    open: false,
    expense: null,
  })

  if (!restaurant) return null

  if (!canView) {
    return <NoAccessState title="Inventory" />
  }

  const lowStockIds = new Set((lowStock ?? []).map((i) => i.id))

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        title="Inventory"
        description="Ingredients, recipes, suppliers, purchase orders and expenses."
        actions={
          !!lowStock?.length && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3.5 w-3.5" /> {lowStock.length} low-stock ingredient
              {lowStock.length === 1 ? '' : 's'}
            </Badge>
          )
        }
      />

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {TABS.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setTab(t.id)}
            className={cn(tab !== t.id && 'text-muted-foreground')}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </Button>
        ))}
      </div>

      {tab === 'ingredients' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {canManage && (
              <Button variant="outline" onClick={() => setRecipeDialogOpen(true)}>
                <UtensilsCrossed className="h-4 w-4" /> Attach recipe to menu item
              </Button>
            )}
            {canManage && (
              <Button onClick={() => setIngredientForm({ open: true, ingredient: null })}>
                <Plus className="h-4 w-4" /> New ingredient
              </Button>
            )}
          </div>

          {ingredientsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !ingredients?.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No ingredients yet</CardTitle>
                <CardDescription>Create ingredients, then attach a recipe to a menu item.</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-2">
              {ingredients.map((ingredient) => (
                <Card key={ingredient.id} className={cn(lowStockIds.has(ingredient.id) && 'border-destructive/50')}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <div className="flex items-center gap-2 font-medium">
                        {ingredient.name}
                        {lowStockIds.has(ingredient.id) && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" /> Low stock
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {ingredient.currentStock} {ingredient.unit} on hand - min {ingredient.minStockLevel}{' '}
                        {ingredient.unit}
                        {ingredient.supplier ? ` - ${ingredient.supplier.name}` : ''}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setAdjustTarget(ingredient)}>
                          <SlidersHorizontal className="h-4 w-4" /> Adjust
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIngredientForm({ open: true, ingredient })}
                        >
                          <Pencil className="h-4 w-4" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() =>
                            deleteIngredient.mutate(ingredient.id, {
                              onSuccess: () => toast.success('Ingredient deleted'),
                              onError: (err) => toast.error(getErrorMessage(err)),
                            })
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {canManage && (
              <Button onClick={() => setSupplierForm({ open: true, supplier: null })}>
                <Plus className="h-4 w-4" /> New supplier
              </Button>
            )}
          </div>

          {suppliersLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : !suppliers?.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No suppliers yet</CardTitle>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-2">
              {suppliers.map((supplier) => (
                <Card key={supplier.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <div className="font-medium">{supplier.name}</div>
                      <p className="text-sm text-muted-foreground">
                        {supplier.phone}
                        {supplier.contactName ? ` - ${supplier.contactName}` : ''}
                        {supplier.email ? ` - ${supplier.email}` : ''}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setSupplierForm({ open: true, supplier })}>
                          <Pencil className="h-4 w-4" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() =>
                            deleteSupplier.mutate(supplier.id, {
                              onSuccess: () => toast.success('Supplier deleted'),
                              onError: (err) => toast.error(getErrorMessage(err)),
                            })
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'purchase-orders' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {canManage && (
              <Button onClick={() => setPoFormOpen(true)} disabled={!suppliers?.length || !ingredients?.length}>
                <Plus className="h-4 w-4" /> New purchase order
              </Button>
            )}
          </div>

          {poLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : !purchaseOrders?.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No purchase orders yet</CardTitle>
                <CardDescription>Create suppliers and ingredients first, then draft a PO.</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-2">
              {purchaseOrders.map((po) => (
                <Card key={po.id}>
                  <CardContent className="space-y-2 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-medium">
                          {po.poNumber}
                          <Badge variant={PO_STATUS_VARIANT[po.status]}>{po.status}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {po.supplier?.name ?? 'Unknown supplier'} - {po.items.length} line item
                          {po.items.length === 1 ? '' : 's'}
                          {po.totalCost != null ? ` - Total ₹${po.totalCost}` : ''}
                        </p>
                      </div>
                      {canManage && (
                        <div className="flex gap-2">
                          {po.status === 'draft' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  updatePoStatus.mutate(
                                    { poId: po.id, status: 'ordered' },
                                    {
                                      onSuccess: () => toast.success('Purchase order marked as ordered'),
                                      onError: (err) => toast.error(getErrorMessage(err)),
                                    },
                                  )
                                }
                              >
                                Mark ordered
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() =>
                                  updatePoStatus.mutate(
                                    { poId: po.id, status: 'cancelled' },
                                    {
                                      onSuccess: () => toast.success('Purchase order cancelled'),
                                      onError: (err) => toast.error(getErrorMessage(err)),
                                    },
                                  )
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                          {po.status === 'ordered' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  receivePo.mutate(po.id, {
                                    onSuccess: () => toast.success('Purchase order received'),
                                    onError: (err) => toast.error(getErrorMessage(err)),
                                  })
                                }
                              >
                                Mark received
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() =>
                                  updatePoStatus.mutate(
                                    { poId: po.id, status: 'cancelled' },
                                    {
                                      onSuccess: () => toast.success('Purchase order cancelled'),
                                      onError: (err) => toast.error(getErrorMessage(err)),
                                    },
                                  )
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <ul className="text-sm text-muted-foreground">
                      {po.items.map((item) => (
                        <li key={item.id}>
                          {item.ingredient?.name ?? item.ingredientId}: {item.quantity} x ₹{item.costPerUnit}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {canManage && (
              <Button onClick={() => setExpenseForm({ open: true, expense: null })}>
                <Plus className="h-4 w-4" /> New expense
              </Button>
            )}
          </div>

          {expensesLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : !expenses?.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No expenses logged yet</CardTitle>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-2">
              {expenses.map((expense) => (
                <Card key={expense.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <div className="flex items-center gap-2 font-medium">
                        {expense.title}
                        <Badge variant="secondary">{expense.category}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        ₹{expense.amount} on {expense.expenseDate}
                        {expense.paidTo ? ` - paid to ${expense.paidTo}` : ''}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setExpenseForm({ open: true, expense })}>
                          <Pencil className="h-4 w-4" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() =>
                            deleteExpense.mutate(expense.id, {
                              onSuccess: () => toast.success('Expense deleted'),
                              onError: (err) => toast.error(getErrorMessage(err)),
                            })
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {canManage && (
        <>
          <SupplierFormDialog
            restaurantId={restaurant.id}
            open={supplierForm.open}
            onOpenChange={(open) => setSupplierForm((s) => ({ ...s, open }))}
            supplier={supplierForm.supplier}
          />
          <IngredientFormDialog
            restaurantId={restaurant.id}
            open={ingredientForm.open}
            onOpenChange={(open) => setIngredientForm((s) => ({ ...s, open }))}
            ingredient={ingredientForm.ingredient}
            suppliers={suppliers ?? []}
          />
          <AdjustStockDialog
            restaurantId={restaurant.id}
            open={!!adjustTarget}
            onOpenChange={(open) => !open && setAdjustTarget(null)}
            ingredient={adjustTarget}
          />
          <RecipeDialog
            restaurantId={restaurant.id}
            open={recipeDialogOpen}
            onOpenChange={setRecipeDialogOpen}
            ingredients={ingredients ?? []}
          />
          <PurchaseOrderFormDialog
            restaurantId={restaurant.id}
            open={poFormOpen}
            onOpenChange={setPoFormOpen}
            suppliers={suppliers ?? []}
            ingredients={ingredients ?? []}
          />
          <ExpenseFormDialog
            restaurantId={restaurant.id}
            open={expenseForm.open}
            onOpenChange={(open) => setExpenseForm((s) => ({ ...s, open }))}
            expense={expenseForm.expense}
          />
        </>
      )}
    </div>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  supplierApi,
  ingredientApi,
  recipeApi,
  purchaseOrderApi,
  expenseApi,
  type SupplierPayload,
  type IngredientPayload,
  type RecipeLineInput,
  type PurchaseOrderItemInput,
  type ExpensePayload,
} from '@/lib/api'
import type { PurchaseOrderStatus } from '@/types/inventory'

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

export function suppliersKey(restaurantId: string | undefined) {
  return ['suppliers', restaurantId] as const
}

export function useSuppliers(restaurantId: string | undefined) {
  return useQuery({
    queryKey: suppliersKey(restaurantId),
    queryFn: () => supplierApi.list(restaurantId!).then((res) => res.data.suppliers),
    enabled: !!restaurantId,
  })
}

export function useCreateSupplier(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: SupplierPayload) => supplierApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersKey(restaurantId) }),
  })
}

export function useUpdateSupplier(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ supplierId, payload }: { supplierId: string; payload: Partial<SupplierPayload> }) =>
      supplierApi.update(restaurantId!, supplierId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersKey(restaurantId) }),
  })
}

export function useDeleteSupplier(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (supplierId: string) => supplierApi.remove(restaurantId!, supplierId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: suppliersKey(restaurantId) }),
  })
}

// ---------------------------------------------------------------------------
// Ingredients
// ---------------------------------------------------------------------------

export function ingredientsKey(restaurantId: string | undefined) {
  return ['ingredients', restaurantId] as const
}

export function lowStockKey(restaurantId: string | undefined) {
  return ['ingredients-low-stock', restaurantId] as const
}

export function movementsKey(restaurantId: string | undefined, ingredientId: string | undefined) {
  return ['stock-movements', restaurantId, ingredientId] as const
}

export function useIngredients(restaurantId: string | undefined) {
  return useQuery({
    queryKey: ingredientsKey(restaurantId),
    queryFn: () => ingredientApi.list(restaurantId!).then((res) => res.data.ingredients),
    enabled: !!restaurantId,
  })
}

export function useLowStockIngredients(restaurantId: string | undefined) {
  return useQuery({
    queryKey: lowStockKey(restaurantId),
    queryFn: () => ingredientApi.lowStock(restaurantId!).then((res) => res.data.ingredients),
    enabled: !!restaurantId,
    refetchInterval: 30_000,
  })
}

export function useCreateIngredient(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: IngredientPayload) => ingredientApi.create(restaurantId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ingredientsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: lowStockKey(restaurantId) })
    },
  })
}

export function useUpdateIngredient(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ingredientId, payload }: { ingredientId: string; payload: Partial<IngredientPayload> }) =>
      ingredientApi.update(restaurantId!, ingredientId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ingredientsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: lowStockKey(restaurantId) })
    },
  })
}

export function useDeleteIngredient(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ingredientId: string) => ingredientApi.remove(restaurantId!, ingredientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ingredientsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: lowStockKey(restaurantId) })
    },
  })
}

export function useAdjustStock(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      ingredientId,
      payload,
    }: {
      ingredientId: string
      payload: { type: 'adjustment' | 'wastage'; quantityDelta: number; notes?: string | null }
    }) => ingredientApi.adjustStock(restaurantId!, ingredientId, payload),
    onSuccess: (_res, { ingredientId }) => {
      queryClient.invalidateQueries({ queryKey: ingredientsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: lowStockKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: movementsKey(restaurantId, ingredientId) })
    },
  })
}

export function useStockMovements(restaurantId: string | undefined, ingredientId: string | undefined) {
  return useQuery({
    queryKey: movementsKey(restaurantId, ingredientId),
    queryFn: () => ingredientApi.listMovements(restaurantId!, ingredientId!).then((res) => res.data.movements),
    enabled: !!restaurantId && !!ingredientId,
  })
}

// ---------------------------------------------------------------------------
// Recipes (per menu item)
// ---------------------------------------------------------------------------

export function recipeKey(restaurantId: string | undefined, menuItemId: string | undefined) {
  return ['recipe', restaurantId, menuItemId] as const
}

export function useRecipe(restaurantId: string | undefined, menuItemId: string | undefined) {
  return useQuery({
    queryKey: recipeKey(restaurantId, menuItemId),
    queryFn: () => recipeApi.get(restaurantId!, menuItemId!).then((res) => res.data.lines),
    enabled: !!restaurantId && !!menuItemId,
  })
}

export function useSetRecipe(restaurantId: string | undefined, menuItemId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (lines: RecipeLineInput[]) => recipeApi.set(restaurantId!, menuItemId!, lines),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recipeKey(restaurantId, menuItemId) }),
  })
}

// ---------------------------------------------------------------------------
// Purchase orders
// ---------------------------------------------------------------------------

export function purchaseOrdersKey(restaurantId: string | undefined) {
  return ['purchase-orders', restaurantId] as const
}

export function usePurchaseOrders(restaurantId: string | undefined, status?: PurchaseOrderStatus) {
  return useQuery({
    queryKey: [...purchaseOrdersKey(restaurantId), status],
    queryFn: () => purchaseOrderApi.list(restaurantId!, status).then((res) => res.data.purchaseOrders),
    enabled: !!restaurantId,
  })
}

export function useCreatePurchaseOrder(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { supplierId: string; expectedDate?: string | null; items: PurchaseOrderItemInput[] }) =>
      purchaseOrderApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: purchaseOrdersKey(restaurantId) }),
  })
}

export function useUpdatePurchaseOrderStatus(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ poId, status }: { poId: string; status: 'ordered' | 'cancelled' }) =>
      purchaseOrderApi.updateStatus(restaurantId!, poId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: purchaseOrdersKey(restaurantId) }),
  })
}

export function useReceivePurchaseOrder(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (poId: string) => purchaseOrderApi.receive(restaurantId!, poId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrdersKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: ingredientsKey(restaurantId) })
      queryClient.invalidateQueries({ queryKey: lowStockKey(restaurantId) })
    },
  })
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

export function expensesKey(restaurantId: string | undefined) {
  return ['expenses', restaurantId] as const
}

export function useExpenses(restaurantId: string | undefined) {
  return useQuery({
    queryKey: expensesKey(restaurantId),
    queryFn: () => expenseApi.list(restaurantId!).then((res) => res.data.expenses),
    enabled: !!restaurantId,
  })
}

export function useCreateExpense(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ExpensePayload) => expenseApi.create(restaurantId!, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: expensesKey(restaurantId) }),
  })
}

export function useUpdateExpense(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ expenseId, payload }: { expenseId: string; payload: Partial<ExpensePayload> }) =>
      expenseApi.update(restaurantId!, expenseId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: expensesKey(restaurantId) }),
  })
}

export function useDeleteExpense(restaurantId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (expenseId: string) => expenseApi.remove(restaurantId!, expenseId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: expensesKey(restaurantId) }),
  })
}

import type { CategoriaGasto, CierreFinanciero, Gasto, Ingreso, ReaperturaAutorizada } from '@prisma/client';

export function mapExpenseCategory(category: CategoriaGasto) {
  return { ...category, id: category.id.toString() };
}

export function mapExpense(expense: Gasto) {
  return {
    ...expense,
    id: expense.id.toString(),
    viajeId: expense.viajeId.toString(),
    categoriaId: expense.categoriaId.toString(),
    valor: expense.valor.toNumber(),
  };
}

export function mapIncome(income: Ingreso) {
  return {
    ...income,
    id: income.id.toString(),
    viajeId: income.viajeId.toString(),
    origenId: income.origenId?.toString() ?? null,
    creadoPor: income.creadoPor.toString(),
    valor: income.valor.toNumber(),
  };
}

export function mapFinancialClose(close: CierreFinanciero) {
  return {
    ...close,
    id: close.id.toString(),
    viajeId: close.viajeId.toString(),
    cerradoPor: close.cerradoPor.toString(),
    kmAlCierre: close.kmAlCierre.toNumber(),
  };
}

export function mapAuthorizedReopening(reopening: ReaperturaAutorizada) {
  return {
    ...reopening,
    id: reopening.id.toString(),
    cierreId: reopening.cierreId.toString(),
    autorizadoPor: reopening.autorizadoPor.toString(),
  };
}

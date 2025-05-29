import { NextRequest, NextResponse } from 'next/server';
import { getAllFormulaItems, createFormulaItem, updateFormulaItem, deleteFormulaItem } from '@/lib/formulas';
import { CreateFormulaItemInput, UpdateFormulaItemInput } from '@/models/formula';

// GET /api/evaluations/formula-items
export async function GET() {
  try {
    const items = await getAllFormulaItems();
    return NextResponse.json({
      success: true,
      data: items
    });
  } catch (error) {
    console.error('Error fetching formula items:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch formula items' },
      { status: 500 }
    );
  }
}

// POST /api/evaluations/formula-items
export async function POST(request: NextRequest) {
  try {
    const body: CreateFormulaItemInput = await request.json();
    const item = await createFormulaItem(body);
    
    return NextResponse.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Error creating formula item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create formula item' },
      { status: 500 }
    );
  }
}

// PUT /api/evaluations/formula-items
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Item ID is required' },
        { status: 400 }
      );
    }

    const body: UpdateFormulaItemInput = await request.json();
    const item = await updateFormulaItem(id, body);
    
    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Error updating formula item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update formula item' },
      { status: 500 }
    );
  }
}

// DELETE /api/evaluations/formula-items
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Item ID is required' },
        { status: 400 }
      );
    }

    const success = await deleteFormulaItem(id);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Formula item deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting formula item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete formula item' },
      { status: 500 }
    );
  }
}
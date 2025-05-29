import { NextRequest, NextResponse } from 'next/server';
import { getDeductionRules, createDeductionRule, updateDeductionRule, deleteDeductionRule } from '@/lib/deductions';
import { CreateDeductionRuleInput, UpdateDeductionRuleInput } from '@/models/deduction';

// GET /api/evaluations/deduction-rules
export async function GET() {
  try {
    const rules = await getDeductionRules();
    return NextResponse.json({
      success: true,
      data: rules
    });
  } catch (error) {
    console.error('Error fetching deduction rules:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch deduction rules' },
      { status: 500 }
    );
  }
}

// POST /api/evaluations/deduction-rules
export async function POST(request: NextRequest) {
  try {
    const body: CreateDeductionRuleInput = await request.json();
    const rule = await createDeductionRule(body);
    return NextResponse.json({
      success: true,
      data: rule
    });
  } catch (error) {
    console.error('Error creating deduction rule:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create deduction rule' },
      { status: 500 }
    );
  }
}

// PUT /api/evaluations/deduction-rules
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Rule ID is required' },
        { status: 400 }
      );
    }

    const body: UpdateDeductionRuleInput = await request.json();
    const rule = await updateDeductionRule(id, body);
    
    if (!rule) {
      return NextResponse.json(
        { success: false, error: 'Rule not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: rule
    });
  } catch (error) {
    console.error('Error updating deduction rule:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update deduction rule' },
      { status: 500 }
    );
  }
}

// DELETE /api/evaluations/deduction-rules
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Rule ID is required' },
        { status: 400 }
      );
    }

    const success = await deleteDeductionRule(id);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Rule not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Rule deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting deduction rule:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete deduction rule' },
      { status: 500 }
    );
  }
}
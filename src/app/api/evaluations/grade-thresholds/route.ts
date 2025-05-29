import { NextRequest, NextResponse } from 'next/server';
import { getAllGradeThresholds, createGradeThreshold, updateGradeThreshold, deleteGradeThreshold } from '@/lib/formulas';
import { CreateGradeThresholdInput, UpdateGradeThresholdInput } from '@/models/formula';

// GET /api/evaluations/grade-thresholds
export async function GET() {
  try {
    const thresholds = await getAllGradeThresholds();
    return NextResponse.json({
      success: true,
      data: thresholds
    });
  } catch (error) {
    console.error('Error fetching grade thresholds:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch grade thresholds' },
      { status: 500 }
    );
  }
}

// POST /api/evaluations/grade-thresholds
export async function POST(request: NextRequest) {
  try {
    const body: CreateGradeThresholdInput = await request.json();
    const threshold = await createGradeThreshold(body);
    
    return NextResponse.json({
      success: true,
      data: threshold
    });
  } catch (error) {
    console.error('Error creating grade threshold:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create grade threshold' },
      { status: 500 }
    );
  }
}

// PUT /api/evaluations/grade-thresholds
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Threshold ID is required' },
        { status: 400 }
      );
    }

    const body: UpdateGradeThresholdInput = await request.json();
    const threshold = await updateGradeThreshold(id, body);
    
    if (!threshold) {
      return NextResponse.json(
        { success: false, error: 'Threshold not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: threshold
    });
  } catch (error) {
    console.error('Error updating grade threshold:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update grade threshold' },
      { status: 500 }
    );
  }
}

// DELETE /api/evaluations/grade-thresholds
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Threshold ID is required' },
        { status: 400 }
      );
    }

    const success = await deleteGradeThreshold(id);
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Threshold not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Grade threshold deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting grade threshold:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete grade threshold' },
      { status: 500 }
    );
  }
}
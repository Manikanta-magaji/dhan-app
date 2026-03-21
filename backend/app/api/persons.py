from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from app.database import get_db
from app.models import Person
from app.schemas import PersonCreate, PersonUpdate, PersonResponse

router = APIRouter(prefix="/persons", tags=["persons"])


@router.post("", response_model=PersonResponse, status_code=status.HTTP_201_CREATED)
async def create_person(person: PersonCreate, db: AsyncSession = Depends(get_db)):
    """Create a new person."""
    db_person = Person(**person.model_dump())
    db.add(db_person)
    await db.flush()
    await db.refresh(db_person)
    return db_person


@router.get("", response_model=List[PersonResponse])
async def list_persons(db: AsyncSession = Depends(get_db)):
    """List all persons."""
    result = await db.execute(select(Person).order_by(Person.id))
    persons = result.scalars().all()
    return persons


@router.get("/{person_id}", response_model=PersonResponse)
async def get_person(person_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific person by ID."""
    result = await db.execute(select(Person).where(Person.id == person_id))
    person = result.scalar_one_or_none()
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    return person


@router.put("/{person_id}", response_model=PersonResponse)
async def update_person(
    person_id: int, 
    person_update: PersonUpdate, 
    db: AsyncSession = Depends(get_db)
):
    """Update a person."""
    result = await db.execute(select(Person).where(Person.id == person_id))
    person = result.scalar_one_or_none()
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    
    update_data = person_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(person, key, value)
    
    await db.flush()
    await db.refresh(person)
    return person


@router.delete("/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_person(person_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a person."""
    result = await db.execute(select(Person).where(Person.id == person_id))
    person = result.scalar_one_or_none()
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    
    await db.delete(person)
    return None

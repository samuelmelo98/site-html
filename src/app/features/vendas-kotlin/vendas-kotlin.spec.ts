import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VendasKotlin } from './vendas-kotlin';

describe('VendasKotlin', () => {
  let component: VendasKotlin;
  let fixture: ComponentFixture<VendasKotlin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VendasKotlin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VendasKotlin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

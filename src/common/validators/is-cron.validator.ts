import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { CronExpressionParser } from 'cron-parser';

@ValidatorConstraint({ async: false })
export class IsCronExpressionConstraint implements ValidatorConstraintInterface {
  validate(cronExpression: any) {
    if (typeof cronExpression !== 'string') return false;
    try {
      CronExpressionParser.parse(cronExpression);
      return true;
    } catch (e) {
      return false;
    }
  }

  defaultMessage() {
    return 'Chuỗi Cron không hợp lệ. Vui lòng kiểm tra lại định dạng.';
  }
}

export function IsCronExpression(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsCronExpressionConstraint,
    });
  };
}

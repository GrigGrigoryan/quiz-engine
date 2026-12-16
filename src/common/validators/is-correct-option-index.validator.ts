import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isCorrectOptionIndex', async: false })
export class IsCorrectOptionIndexConstraint implements ValidatorConstraintInterface {
  validate(correctOptionIndex: any, args: ValidationArguments) {
    const object = args.object as any;
    const options = object.options;

    // If options array doesn't exist or isn't an array, let other validators handle it
    if (!Array.isArray(options)) {
      return true;
    }

    // correctOptionIndex must be a number
    if (typeof correctOptionIndex !== 'number') {
      return false;
    }

    // correctOptionIndex must be >= 0 and < options.length
    return correctOptionIndex >= 0 && correctOptionIndex < options.length;
  }

  defaultMessage(args: ValidationArguments) {
    const object = args.object as any;
    const options = object.options;

    if (Array.isArray(options)) {
      return `correctOptionIndex must be between 0 and ${options.length - 1} (you have ${options.length} options)`;
    }

    return 'correctOptionIndex is out of bounds';
  }
}

export function IsCorrectOptionIndex(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsCorrectOptionIndexConstraint,
    });
  };
}

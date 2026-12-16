import {DataSource} from 'typeorm';

/**
 * Decorator to wrap method in a database transaction
 * Usage: @Transactional() on service methods
 */
export function Transactional() {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      // Get DataSource from the service instance
      const dataSource: DataSource = (this as any).dataSource;

      if (!dataSource) {
        throw new Error(
          'DataSource not found. Make sure to inject DataSource in the service.',
        );
      }

      // Execute the method within a transaction
      return await dataSource.transaction(async (manager) => {
        // Replace repositories with transactional ones
        const originalRepos: any = {};

        // Save original repositories
        for (const key of Object.keys(this)) {
          if (key.includes('Repository') || key.includes('View')) {
            originalRepos[key] = (this as any)[key];
            // Replace with transaction manager's repository
            (this as any)[key] = manager.getRepository(
              originalRepos[key].target || originalRepos[key].metadata.target,
            );
          }
        }

        try {
          // Execute original method with transactional repositories
	        return await originalMethod.apply(this, args);
        } finally {
          // Restore original repositories
          for (const key of Object.keys(originalRepos)) {
            (this as any)[key] = originalRepos[key];
          }
        }
      });
    };

    return descriptor;
  };
}

//todo

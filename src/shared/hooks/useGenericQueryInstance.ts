import { TinybaseQueryDefinition } from '@/core/db/queries-helper';
import { TableIdFromSchema, WithId } from '@/core/db/types';
import { useEffect, useState } from 'react';
import { Id } from 'tinybase';
import { OptionalSchemas, ParamValues } from 'tinybase/with-schemas';

const useGenericQueryInstance = <
  Schema extends OptionalSchemas,
  RootTableId extends TableIdFromSchema<Schema[0]>,
  ParamDef extends ParamValues,
  QueryResult extends WithId<unknown>
>(
  querySuffix: Id,
  initialQuery: TinybaseQueryDefinition<
    Schema,
    RootTableId,
    ParamDef,
    QueryResult
  >,
  initialParams?: ParamDef
) => {
  const [query] = useState(() => initialQuery.clone(querySuffix));
  useEffect(() => {
    // don't load params beyond init
    // this hook is supposed to be used with useGenericQueryParamsState
    if (initialParams) {
      query.loadParams(initialParams);
    }
    return () => {
      query.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return query;
};

export default useGenericQueryInstance;

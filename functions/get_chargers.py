from boto3.dynamodb.conditions import Key

from functions.db import table
from functions.responses import json_response
from functions.towns import normalize_town


def handler(event, context):
    # TODO: read ?town=... from event["queryStringParameters"] (it is None when there are no parameters)
    #       and normalize it exactly the way sync_chargers did when writing.
    # TODO: Query the table's GSI for that town. Not a Scan: it would read the whole table.
    # TODO: return json_response(200, {...}) with the chargers and how many there are
    query_params = event.get("queryStringParameters") or {}
    town = normalize_town(query_params.get("town"))

    if town:
        result = table.query(
            IndexName="TownIndex",
            KeyConditionExpression=Key("town").eq(town)
        )
        chargers = result["Items"]

        while "LastEvaluatedKey" in result:
            result = table.query(
                IndexName="TownIndex",
                KeyConditionExpression=Key("town").eq(town),
                ExclusiveStartKey=result["LastEvaluatedKey"]
            )
            chargers.extend(result["Items"])

    else:
        result = table.scan()
        chargers = result["Items"]

        while "LastEvaluatedKey" in result:
            result = table.scan(
                ExclusiveStartKey=result["LastEvaluatedKey"]
            )
            chargers.extend(result["Items"])

    return json_response(
        200,
        {
            "town": town if town else "Srbija",
            "count": len(chargers),
            "chargers": chargers
        }
    )